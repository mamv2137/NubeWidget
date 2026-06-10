import type { PlacementLocation, RenderableBlock } from "@nube/contracts";

/**
 * Resolves where to insert a block. Tries the placement's explicit selector first, then a
 * list of common Tiendanube theme anchors per location. Returns null if nothing matches so
 * the caller can skip gracefully (never throw / never break the page).
 */
const DEFAULTS: Record<PlacementLocation, string[]> = {
  pdp: [
    "[data-store='product-info']",
    ".js-product-form",
    "form[action*='/comprar']",
    "form[action*='cart']",
    "[data-component='product']",
    "main",
  ],
  cart: ["[data-store='cart']", ".js-cart", "form[action*='cart']", "main"],
};

export interface AnchorTarget {
  el: Element;
  mode: "after" | "append";
}

export function resolveAnchor(block: RenderableBlock, location: PlacementLocation): AnchorTarget | null {
  if (block.anchor) {
    const custom = document.querySelector(block.anchor);
    if (custom) return { el: custom, mode: "after" };
  }
  for (const sel of DEFAULTS[location]) {
    const found = document.querySelector(sel);
    if (found) return { el: found, mode: sel === "main" ? "append" : "after" };
  }
  return null;
}

export function insertAt(target: AnchorTarget, node: Element): void {
  if (target.mode === "append") target.el.appendChild(node);
  else target.el.insertAdjacentElement("afterend", node);
}
