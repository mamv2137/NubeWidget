import {
  AUTO_ANCHOR_CHAINS,
  LEGACY_PRODUCT_INFO_ANCHOR,
  TN_PRODUCT_INFO_ANCHOR,
  isNubeSlotSelector,
  type PlacementLocation,
  type RenderableBlock,
} from "@nube/contracts";

/**
 * Resolves where to insert a block. Tries the placement's explicit selector first, then the
 * auto chain (Nube SDK slots first, legacy data-store hooks last). Returns null if nothing
 * matches so the caller can skip gracefully (never throw / never break the page).
 */

/** Exact selector → fallbacks tried in order. */
const SELECTOR_ALIASES: Record<string, readonly string[]> = {
  [TN_PRODUCT_INFO_ANCHOR]: [TN_PRODUCT_INFO_ANCHOR, LEGACY_PRODUCT_INFO_ANCHOR],
  [LEGACY_PRODUCT_INFO_ANCHOR]: [TN_PRODUCT_INFO_ANCHOR, LEGACY_PRODUCT_INFO_ANCHOR],
  "[data-store='cart']": ["[data-store='cart']", "[data-store^='cart-']"],
};

export interface AnchorTarget {
  el: Element;
  mode: "after" | "append";
}

/** Legacy hooks where blocks mount inside the element (end), not after it. */
const LEGACY_APPEND_SELECTORS = new Set([
  "main",
  "[data-component='product']",
  "[data-store='cart']",
  "[data-store^='cart-']",
]);

function insertMode(resolvedSelector: string): "after" | "append" {
  if (isNubeSlotSelector(resolvedSelector)) return "append";
  return LEGACY_APPEND_SELECTORS.has(resolvedSelector) ? "append" : "after";
}

function querySelectorChain(selector: string): { el: Element; resolvedSelector: string } | null {
  const chain = SELECTOR_ALIASES[selector] ?? [selector];
  for (const sel of chain) {
    const el = document.querySelector(sel);
    if (el) return { el, resolvedSelector: sel };
  }
  return null;
}

export function resolveAnchor(block: RenderableBlock, location: PlacementLocation): AnchorTarget | null {
  if (block.anchor) {
    const match = querySelectorChain(block.anchor);
    if (!match) {
      console.warn(`[nubewidgets] anchor not found for block ${block.instance_id}: "${block.anchor}"`);
      return null;
    }
    return { el: match.el, mode: insertMode(match.resolvedSelector) };
  }
  for (const sel of AUTO_ANCHOR_CHAINS[location]) {
    const match = querySelectorChain(sel);
    if (match) return { el: match.el, mode: insertMode(match.resolvedSelector) };
  }
  return null;
}

export function insertAt(target: AnchorTarget, node: Element): void {
  if (target.mode === "append") {
    if (target.el.classList.contains("js-nubesdk-slot") || target.el.hasAttribute("data-nubesdk-slot")) {
      node.classList.add("nw-in-nube-slot");
    }
    target.el.appendChild(node);
  } else {
    target.el.insertAdjacentElement("afterend", node);
  }
}
