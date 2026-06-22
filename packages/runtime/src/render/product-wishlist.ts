import type { RenderableBlock } from "@nube/contracts";
import type { BlockEmit, RenderFn } from "./dom";

const STORAGE_KEY = "nw_wishlist";

interface Config {
  label?: string;
  activeColor?: string;
}

function getWishlist(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveWishlist(ids: Set<string>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    /* ignore quota errors */
  }
}

export const renderProductWishlist: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const activeColor = cfg.activeColor ?? "#e11d48";
  const label = cfg.label ?? "Agregar a favoritos";
  const variant = block.structural_variant ?? "default";

  // Resolve product ID from the page — check DOM attributes set by the theme
  const productId =
    document.querySelector<HTMLElement>("[data-product-id]")?.dataset["productId"] ??
    document.querySelector<HTMLElement>("[data-store-product-id]")?.dataset["storeProductId"] ??
    "";

  // Position class
  const posClass = variant === "bottom-right" ? "nw-wish-br" : "nw-wish-tr";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `nw-wish-btn ${posClass}`;
  btn.setAttribute("aria-label", label);
  btn.title = label;

  const wishlist = getWishlist();
  let active = productId ? wishlist.has(productId) : false;

  function renderHeart(isActive: boolean) {
    const color = isActive ? activeColor : "none";
    const stroke = isActive ? activeColor : "currentColor";
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="${color}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
    btn.style.color = isActive ? activeColor : "";
  }

  renderHeart(active);

  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    active = !active;
    const list = getWishlist();
    if (active) {
      if (productId) list.add(productId);
    } else {
      if (productId) list.delete(productId);
    }
    saveWishlist(list);
    renderHeart(active);
    emit("block_clicked", { action: "wishlist_toggle", product_id: productId, active });
  });

  // Find the product image container to overlay the button
  const imgContainer =
    root.querySelector<HTMLElement>(".js-product-main-images") ??
    root.querySelector<HTMLElement>("[data-product-images]") ??
    root.querySelector<HTMLElement>(".product-gallery") ??
    null;

  const target = imgContainer ?? root;
  const style = getComputedStyle(target);
  if (style.position === "static") target.style.position = "relative";

  target.appendChild(btn);

  emit("block_viewed", { product_id: productId });
};
