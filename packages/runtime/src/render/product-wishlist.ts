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

/**
 * Product Wishlist renderer.
 *
 * The recommended placement is a Nube SDK image slot, e.g.:
 *   data-nubesdk-slot="product_detail_image_top_right"
 *
 * Those slots are already `position:absolute; z-index:999` inside the Swiper
 * gallery — the theme handles all positioning. The runtime appends `root`
 * inside the slot, so the button just needs to sit as a normal child of root.
 *
 * No absolute positioning is applied on the button itself.
 */
export const renderProductWishlist: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const activeColor = cfg.activeColor ?? "#e11d48";
  const label = cfg.label ?? "Agregar a favoritos";

  // Resolve product ID from theme-injected attributes
  const productId =
    document.querySelector<HTMLElement>("[data-product-id]")?.dataset["productId"] ??
    document.querySelector<HTMLElement>("[data-store-product-id]")?.dataset["storeProductId"] ??
    "";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "nw-wish-btn";
  btn.setAttribute("aria-label", label);
  btn.title = label;

  const wishlist = getWishlist();
  let active = productId ? wishlist.has(productId) : false;

  function renderHeart(isActive: boolean) {
    const fill = isActive ? activeColor : "none";
    const stroke = isActive ? activeColor : "currentColor";
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  }

  renderHeart(active);

  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    active = !active;
    const list = getWishlist();
    if (productId) {
      if (active) list.add(productId);
      else list.delete(productId);
    }
    saveWishlist(list);
    renderHeart(active);
    emit("block_clicked", { action: "wishlist_toggle", product_id: productId, active });
  });

  root.appendChild(btn);
  emit("block_viewed", { product_id: productId });
};
