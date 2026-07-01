import { createHash } from "node:crypto";
import { NextResponse, after, type NextRequest } from "next/server";
import { eq, schema, withSystem } from "@nube/db";
import { verifyWebhookHmac } from "@nube/tiendanube";
import { logger } from "@nube/observability";
import { env } from "@/lib/env";
import { markStoreUninstalled, resolveActiveStoreId } from "@/lib/provisioning";
import { syncOrder } from "@/lib/orders-sync-service";

const ORDER_EVENTS = new Set(["order/created", "order/paid", "order/updated"]);

export const runtime = "nodejs";

const log = logger.child({ component: "webhooks.tiendanube" });

interface TnWebhookBody {
  store_id?: number | string;
  event?: string;
  id?: number | string;
}

/**
 * Inbound Tiendanube webhooks. Verify HMAC over the RAW body, then process idempotently
 * (deduped by store+event+resource). Always 200 after a verified delivery so Tiendanube
 * doesn't retry a successfully-recorded event.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  const header = req.headers.get("x-linkedstore-hmac-sha256") ?? "";
  const hmacOk = verifyWebhookHmac(raw, header, env.tiendanubeClientSecret());

  let body: TnWebhookBody = {};
  try {
    body = JSON.parse(raw) as TnWebhookBody;
  } catch {
    // keep body empty; recorded below for forensics
  }

  const tnEvent = body.event ?? "unknown";
  const tnStoreId = body.store_id != null ? String(body.store_id) : null;
  const resourceId = body.id != null ? String(body.id) : createHash("sha256").update(raw).digest("hex").slice(0, 32);
  const dedupeKey = `${tnStoreId ?? "?"}:${tnEvent}:${resourceId}`;

  if (!hmacOk) {
    log.warn("rejected webhook (bad hmac)", { tn_event: tnEvent });
    await withSystem((tx) =>
      tx
        .insert(schema.webhookEvents)
        .values({ tnEvent, dedupeKey, payload: body as Record<string, unknown>, hmacOk: false })
        .onConflictDoNothing({ target: schema.webhookEvents.dedupeKey }),
    ).catch(() => undefined);
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const inserted = await withSystem((tx) =>
    tx
      .insert(schema.webhookEvents)
      .values({ tnEvent, dedupeKey, payload: body as Record<string, unknown>, hmacOk: true })
      .onConflictDoNothing({ target: schema.webhookEvents.dedupeKey })
      .returning({ id: schema.webhookEvents.id }),
  );

  // Already processed (duplicate delivery): ack without re-running side effects.
  if (inserted.length === 0) {
    log.info("duplicate webhook ignored", { dedupe_key: dedupeKey });
    return NextResponse.json({ ok: true, duplicate: true });
  }

  if (tnEvent === "app/uninstalled" && tnStoreId) {
    await markStoreUninstalled(tnStoreId);
  }

  // Project orders for revenue + widget attribution. Done after the response so a slow
  // REST detail fetch never delays the webhook ack; failures are logged, not retried
  // (the raw payload stays in webhook_events for later backfill).
  if (ORDER_EVENTS.has(tnEvent) && tnStoreId && body.id != null) {
    const tnOrderId = String(body.id);
    after(async () => {
      try {
        const storeId = await resolveActiveStoreId(tnStoreId);
        if (storeId) await syncOrder(storeId, tnOrderId);
      } catch (err) {
        log.error("order sync failed", { err, tn_event: tnEvent, tn_order_id: tnOrderId });
      }
    });
  }

  await withSystem((tx) =>
    tx
      .update(schema.webhookEvents)
      .set({ processedAt: new Date() })
      .where(eq(schema.webhookEvents.dedupeKey, dedupeKey)),
  );

  log.info("webhook processed", { tn_event: tnEvent, tn_store_id: tnStoreId });
  return NextResponse.json({ ok: true });
}
