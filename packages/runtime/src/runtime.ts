import type { RuntimeConfigResponse } from "@nube/contracts";
import { createEmitter } from "./events";
import { defineSmartBlock, ELEMENT_NAME, type NubeSmartBlock } from "./smart-block";
import { insertAt, resolveAnchor } from "./anchors";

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

const noopEmitter = { emit: () => { }, flush: () => { } };

function ensureHostStyles(): void {
  if (document.getElementById("nube-host-styles")) return;
  const style = document.createElement("style");
  style.id = "nube-host-styles";
  style.textContent = `${ELEMENT_NAME}{display:block;margin-block:var(--nw-host-margin,12px);margin-inline:0}${ELEMENT_NAME}.nw-in-nube-slot{width:100%;max-width:100%;margin-inline:0}`;
  document.head.appendChild(style);
}

export function mount(boot: BootPayload): void {
  const { response, productId, preview } = boot;
  if (!response.blocks.length) return;

  defineSmartBlock();
  ensureHostStyles();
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
  for (const block of ordered) {
    const anchor = resolveAnchor(block, response.location);
    if (!anchor) {
      console.warn(`[nubewidgets] no anchor found for block ${block.instance_id} (${block.definition_key}); skipping`);
      continue;
    }
    const node = document.createElement(ELEMENT_NAME) as NubeSmartBlock;
    node.block = block;
    node.pageEmit = (type, blockInstanceId, props) => emitter.emit(type, blockInstanceId, props);
    insertAt(anchor, node);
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
