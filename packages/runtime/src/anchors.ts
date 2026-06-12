import {
  LEGACY_PRODUCT_INFO_ANCHOR,
  TN_PRODUCT_INFO_ANCHOR,
  type PlacementLocation,
  type RenderableBlock,
} from "@nube/contracts";

/**
 * Resolves where to insert a block. Tries the placement's explicit selector first, then a
 * list of common Tiendanube theme anchors per location. Returns null if nothing matches so
 * the caller can skip gracefully (never throw / never break the page).
 */
const DEFAULTS: Record<PlacementLocation, string[]> = {
  pdp: [
    TN_PRODUCT_INFO_ANCHOR,
    LEGACY_PRODUCT_INFO_ANCHOR,
    ".js-product-form",
    "form[action*='/comprar']",
    "form[action*='cart']",
    "[data-component='product']",
    "main",
  ],
  cart: ["[data-store='cart']", "[data-store^='cart-']", ".js-cart", "form[action*='cart']", "main"],
};

/** Exact selector → fallbacks tried in order (newest TN themes first). */
const SELECTOR_ALIASES: Record<string, readonly string[]> = {
  [TN_PRODUCT_INFO_ANCHOR]: [TN_PRODUCT_INFO_ANCHOR, LEGACY_PRODUCT_INFO_ANCHOR],
  [LEGACY_PRODUCT_INFO_ANCHOR]: [TN_PRODUCT_INFO_ANCHOR, LEGACY_PRODUCT_INFO_ANCHOR],
  "[data-store='cart']": ["[data-store='cart']", "[data-store^='cart-']"],
};

export interface AnchorTarget {
  el: Element;
  mode: "after" | "append";
}

/** Selectors where blocks mount inside the element (end), not after it. */
const APPEND_SELECTORS = new Set([
  "main",
  "[data-component='product']",
  "[data-store='cart']",
  "[data-store^='cart-']",
]);

function insertMode(selector: string): "after" | "append" {
  return APPEND_SELECTORS.has(selector) ? "append" : "after";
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
  for (const sel of DEFAULTS[location]) {
    const match = querySelectorChain(sel);
    if (match) return { el: match.el, mode: insertMode(match.resolvedSelector) };
  }
  return null;
}

export function insertAt(target: AnchorTarget, node: Element): void {
  if (target.mode === "append") target.el.appendChild(node);
  else target.el.insertAdjacentElement("afterend", node);
}
