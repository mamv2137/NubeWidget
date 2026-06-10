import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";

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

export const renderBundleCrossSell: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const products = cfg.products ?? [];

  const header = el("div", { class: "nw-row nw-between" }, [
    el("strong", { class: "nw-title", text: cfg.title ?? "Combo recomendado" }),
    cfg.discountLabel ? el("span", { class: "nw-badge", text: cfg.discountLabel }) : null,
  ]);

  const list = el(
    "div",
    { class: "nw-list" },
    products.map((p) => el("div", { class: "nw-item", text: `• ${p.title || p.id}` })),
  );

  const cta = el("button", { class: "nw-cta", text: cfg.ctaText ?? "Agregar combo", attrs: { type: "button" } });
  cta.addEventListener("click", () => {
    emit("block_clicked", { action: "cta", products: products.map((p) => p.id) });
    // assisted_add_to_cart is emitted once the storefront add-to-cart hook fires (F4 follow-up).
  });

  root.append(header, list, cta);
};
