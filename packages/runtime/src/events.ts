import type { PlacementLocation, StorefrontEventType } from "@nube/contracts";

/**
 * Batched, beacon-based event emitter. Events are buffered and flushed via
 * navigator.sendBeacon on a short debounce and on page hide, so emitting is cheap and
 * survives navigation. Shape matches the StorefrontEvent contract.
 */

export interface EmitterContext {
  storeId: string;
  ingestUrl: string;
  location: PlacementLocation;
  productId?: string;
}

interface QueuedEvent {
  event_id: string;
  type: StorefrontEventType;
  store_id: string;
  block_instance_id: string;
  visitor_id: string;
  session_id: string;
  location: PlacementLocation;
  product_id?: string;
  props?: Record<string, unknown>;
  ts: string;
}

function uuid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function persistentId(key: string, store: Storage): string {
  try {
    const existing = store.getItem(key);
    if (existing) return existing;
    const id = uuid();
    store.setItem(key, id);
    return id;
  } catch {
    return uuid();
  }
}

export interface Emitter {
  emit(type: StorefrontEventType, blockInstanceId: string, props?: Record<string, unknown>): void;
  flush(): void;
}

export function createEmitter(ctx: EmitterContext): Emitter {
  const visitorId = persistentId("nw_vid", localStorage);
  const sessionId = persistentId("nw_sid", sessionStorage);
  let queue: QueuedEvent[] = [];
  let timer: number | null = null;

  function flush() {
    if (queue.length === 0) return;
    const batch = { store_id: ctx.storeId, events: queue };
    queue = [];
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    try {
      const body = JSON.stringify(batch);
      // text/plain keeps the request CORS-"simple" so sendBeacon works cross-origin
      // (application/json would require a preflight, which beacons cannot do).
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ctx.ingestUrl, new Blob([body], { type: "text/plain;charset=UTF-8" }));
      } else {
        void fetch(ctx.ingestUrl, { method: "POST", body, headers: { "content-type": "text/plain;charset=UTF-8" }, keepalive: true });
      }
    } catch {
      /* best-effort: never break the storefront */
    }
  }

  function emit(type: StorefrontEventType, blockInstanceId: string, props?: Record<string, unknown>) {
    queue.push({
      event_id: uuid(),
      type,
      store_id: ctx.storeId,
      block_instance_id: blockInstanceId,
      visitor_id: visitorId,
      session_id: sessionId,
      location: ctx.location,
      product_id: ctx.productId,
      props,
      ts: new Date().toISOString(),
    });
    if (timer === null) timer = window.setTimeout(flush, 1200);
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
  }

  return { emit, flush };
}
