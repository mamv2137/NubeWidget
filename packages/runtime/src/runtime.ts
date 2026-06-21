import type { RuntimeConfigResponse } from "@nube/contracts";
import { createEmitter } from "./events";
import { defineSmartBlock, ELEMENT_NAME, type NubeSmartBlock } from "./smart-block";
import { insertAt, resolveAnchor } from "./anchors";
import { createPlatformContext } from "./platform";
import { buildPageContext, evaluateTargeting } from "./targeting";
import { createGridObserver } from "./observer";

/**
 * Runtime entry (lazy-loaded by the loader). Mounts each renderable block into its anchor
 * as an isolated Web Component and wires a single batched event emitter for the page.
 */

interface BootPayload {
  response: RuntimeConfigResponse;
  productId?: string;
  /** Dashboard live preview — skip network event ingestion. */
  preview?: boolean;
}

const noopEmitter = { emit: () => {}, flush: () => {} };

function ensureHostStyles(): void {
  if (document.getElementById("nube-host-styles")) return;
  const style = document.createElement("style");
  style.id = "nube-host-styles";
  style.textContent =
    `${ELEMENT_NAME}{display:block;margin-block:var(--nw-host-margin,12px);margin-inline:0}` +
    `${ELEMENT_NAME}.nw-in-nube-slot{width:100%;max-width:100%;margin-inline:0}` +
    // Non-inline render modes: runtime owns the positioning (attached to <body>).
    `${ELEMENT_NAME}.nw-mode-floating{position:fixed;right:16px;bottom:16px;max-width:360px;width:auto;margin:0;z-index:2147483000}` +
    `${ELEMENT_NAME}.nw-mode-sticky{position:fixed;top:0;left:0;right:0;width:100%;max-width:100%;margin:0;z-index:2147483000}`;
  document.head.appendChild(style);
}

type RenderMode = "inline" | "sticky" | "floating" | "overlay";

/** Locations that correspond to product listing pages — grid observer is relevant here. */
const PLP_LOCATIONS = new Set(["global"] as const);

export function mount(boot: BootPayload): void {
  const { response, productId, preview } = boot;
  if (!response.blocks.length) return;

  defineSmartBlock();
  ensureHostStyles();

  const platform = createPlatformContext();
  const pageCtx = buildPageContext({
    storeId: response.storeId,
    productId: productId != null ? Number(productId) : null,
    categoryIds: platform.getCategoryIds(),
    categoryHandles: platform.getCategoryHandles(),
  });

  const emitter = preview
    ? noopEmitter
    : createEmitter({
        storeId: response.storeId,
        ingestUrl: response.ingestUrl,
        location: response.location,
        productId,
      });

  // Lower priority inserts first so higher priority sits closer to the anchor (afterend).
  const ordered = [...response.blocks].sort((a, b) => a.priority - b.priority);

  // Only one sticky bar per edge (MVP: top). Highest priority wins; others demote to inline.
  const stickyKeeper = ordered
    .filter((b) => (b.render_mode ?? "inline") === "sticky")
    .reduce<(typeof ordered)[number] | null>(
      (best, b) => (best && best.priority >= b.priority ? best : b),
      null,
    );

  /** Tracks instance ids that have already been mounted to prevent duplicate mounts on re-runs. */
  const mountedIds = new Set<string>();

  /** Mount all blocks that pass the targeting filter. Idempotent — skips already-mounted blocks. */
  function mountBlocks(): number {
    let mounted = 0;
    for (const block of ordered) {
      try {
        if (mountedIds.has(block.instance_id)) continue;
        if (!evaluateTargeting(block.targeting, pageCtx)) continue;

        const mode = (block.render_mode ?? "inline") as RenderMode;
        const node = document.createElement(ELEMENT_NAME) as NubeSmartBlock;
        node.block = block;
        node.storeTheme = response.storeTheme;
        node.pageEmit = (type, blockInstanceId, props) =>
          emitter.emit(type, blockInstanceId, props);

        let effectiveMode: RenderMode = mode;
        if (mode === "sticky" && block !== stickyKeeper) {
          console.warn(
            `[nubewidgets] sticky edge already taken; block ${block.instance_id} falls back to inline`,
          );
          effectiveMode = "inline";
        }

        // Fixed modes attach to <body> and are positioned by the host mode class (anchor ignored).
        if (effectiveMode === "sticky" || effectiveMode === "floating") {
          node.classList.add(`nw-mode-${effectiveMode}`);
          document.body.appendChild(node);
          mountedIds.add(block.instance_id);
          mounted++;
          continue;
        }

        // inline + overlay mount at the resolved anchor (overlay's trigger lives inline).
        const anchor = resolveAnchor(block, response.location);
        if (!anchor) {
          console.warn(
            `[nubewidgets] no anchor found for block ${block.instance_id} (${block.definition_key}); skipping`,
          );
          continue;
        }
        insertAt(anchor, node);
        mountedIds.add(block.instance_id);
        mounted++;
      } catch (err) {
        console.warn(`[nubewidgets] failed to mount block ${block.instance_id}`, err);
      }
    }
    return mounted;
  }

  mountBlocks();

  // Start a grid observer if the page is a global/listing location — so blocks are
  // re-evaluated when infinite scroll or AJAX filters add new content to the DOM.
  const hasPlpBlocks = PLP_LOCATIONS.has(response.location as "global");
  if (hasPlpBlocks) {
    createGridObserver(() => mountBlocks());
  }
}

// Auto-mount if the loader already staged a boot payload.
declare global {
  interface Window {
    __NUBE_BOOT__?: BootPayload;
    NubeWidgets?: { mount: (boot: BootPayload) => void };
  }
}

const w = window;
w.NubeWidgets = { mount };
if (w.__NUBE_BOOT__) mount(w.__NUBE_BOOT__);
