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
 * Find the product image gallery container.
 *
 * Tiendanube themes wrap their Swiper gallery in a container element. We search
 * the full document (NOT `root` — the widget anchor is elsewhere in the page)
 * trying the most common theme class patterns in order of specificity.
 *
 * For Swiper-based themes the structure is typically:
 *   .js-product-main-images (or similar)
 *     └── .swiper[-container]
 *           └── .swiper-wrapper
 *                 └── .swiper-slide
 *                       └── a > img
 *
 * We want to position the button inside the outermost fixed-size wrapper so it
 * stays in the same spot regardless of which slide is active.
 */
function findImageContainer(): HTMLElement | null {
  const selectors = [
    // Tiendanube-specific wrappers
    ".js-product-main-images",
    "[data-product-images]",
    ".product-gallery",
    ".product__images",
    ".product__image-wrapper",
    ".product-image-container",
    // Swiper root (last resort — may be too wide if the theme has multiple swipers)
    ".swiper",
    ".swiper-container",
  ];

  for (const sel of selectors) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) return el;
  }
  return null;
}

export const renderProductWishlist: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const activeColor = cfg.activeColor ?? "#e11d48";
  const label = cfg.label ?? "Agregar a favoritos";
  const variant = block.structural_variant ?? "default";

  // Resolve product ID from theme-injected attributes
  const productId =
    document.querySelector<HTMLElement>("[data-product-id]")?.dataset["productId"] ??
    document.querySelector<HTMLElement>("[data-store-product-id]")?.dataset["storeProductId"] ??
    "";

  // The button is injected into the image gallery, not into the placement anchor.
  // Collapse root so it takes no space at its placement location.
  root.style.cssText = "display:none!important";

  const posClass = variant === "bottom-right" ? "nw-wish-br" : "nw-wish-tr";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `nw-wish-btn ${posClass}`;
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

  const container = findImageContainer();

  if (container) {
    // Make the container the positioning context for the absolute button
    if (getComputedStyle(container).position === "static") {
      container.style.position = "relative";
    }
    container.appendChild(btn);
  } else {
    // Fallback: couldn't find the gallery — append to body with fixed position so it's
    // at least visible rather than silently dropped.
    console.warn("[nubewidgets] product-wishlist: no image container found, falling back to body");
    btn.style.cssText += ";position:fixed;top:80px;right:16px;z-index:9999";
    document.body.appendChild(btn);
  }

  emit("block_viewed", { product_id: productId });
};
