import type { RenderableBlock } from "@nube/contracts";
import { type BlockEmit, type RenderFn } from "./dom";
import { atom, nwBadge, nwButton } from "../atoms";

interface Product {
  id: string;
  title?: string;
}
interface Config {
  title?: string;
  ctaText?: string;
  discountLabel?: string;
  products?: Product[];
}

/**
 * Bundle / Cross-sell, composed from atoms. Stable atom ids (`title`, `discount`, `product-<i>`,
 * `cta`) carry per-element overrides; the CTA and badge default to the brand `accent` role (via their
 * classes / atom defaults), so they track the token cascade. Default look matches pre-migration.
 */
export const renderBundleCrossSell: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const overrides = block.element_styles ?? {};
  const products = cfg.products ?? [];

  const header = atom("div", { atomId: "header", class: "nw-row nw-between", overrides }, [
    atom("strong", { atomId: "title", class: "nw-title", text: cfg.title ?? "Combo recomendado", overrides }),
    cfg.discountLabel ? nwBadge({ atomId: "discount", text: cfg.discountLabel, overrides }) : null,
  ]);

  const list = atom(
    "div",
    { atomId: "list", class: "nw-list", overrides },
    products.map((p, i) =>
      atom("div", { atomId: `product-${i}`, class: "nw-item", text: `• ${p.title || p.id}`, overrides }),
    ),
  );

  const cta = nwButton({
    atomId: "cta",
    text: cfg.ctaText ?? "Agregar combo",
    overrides,
    onClick: () =>
      emit("block_clicked", { action: "cta", products: products.map((p) => p.id) }),
    // assisted_add_to_cart is emitted once the storefront add-to-cart hook fires (F4 follow-up).
  });

  root.append(header, list, cta);
};
