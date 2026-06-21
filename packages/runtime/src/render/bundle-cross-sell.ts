import type { ElementStyles, RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";
import { atom, nwBadge, nwButton } from "../atoms";
import { styleToHoverVars } from "../atoms/style-css";
import { BUNDLE_CROSS_SELL_ELEMENTS as EL } from "@nube/blocks/elements";
import { addToCart } from "../cart";

interface Product {
  id: string;
  title?: string;
  image?: string;
  price?: string;
  oldPrice?: string;
  variants?: { id: string; label: string }[];
  inStock?: boolean;
}
interface Config {
  eyebrow?: string;
  title?: string;
  ctaText?: string;
  discountLabel?: string;
  products?: Product[];
}

const SVG = {
  plus: '<svg class="ic-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg class="ic-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7 9 18l-5-5"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
};

/** A product thumbnail; falls back to a tinted placeholder when no image is set. */
function thumb(p: Product): HTMLElement {
  const box = el("div", { class: "nw-bundle-thumb" });
  if (p.image) box.append(el("img", { attrs: { src: p.image, alt: p.title ?? "", loading: "lazy" } }));
  else box.classList.add("nw-bundle-thumb-empty");
  return box;
}

/**
 * The per-item add control. Clicking calls the Tiendanube cart API, then morphs
 * +→spinner→✓. A second click removes the item and resets to idle.
 * Emits `assisted_add_to_cart` on successful add.
 */
function addButton(p: Product, variantSelect: HTMLSelectElement | null, emit: BlockEmit): HTMLButtonElement {
  const btn = el("button", { class: "nw-bundle-add", attrs: { type: "button", "data-state": "idle", "aria-label": `Agregar ${p.title ?? p.id}` } });
  btn.innerHTML = `${SVG.plus}${SVG.check}<span class="spinner" aria-hidden="true"></span>`;

  btn.addEventListener("click", async () => {
    const state = btn.getAttribute("data-state");
    if (state === "loading") return;

    const variantId = variantSelect?.value ?? (p.variants?.[0]?.id ?? p.id);

    if (state === "added") {
      btn.setAttribute("data-state", "idle");
      btn.setAttribute("aria-label", `Agregar ${p.title ?? p.id}`);
      return;
    }

    btn.setAttribute("data-state", "loading");

    const result = await addToCart(variantId);

    if (result.ok) {
      btn.setAttribute("data-state", "added");
      btn.setAttribute("aria-label", `${p.title ?? p.id} agregado`);
      btn.classList.add("pop");
      window.setTimeout(() => btn.classList.remove("pop"), 420);
      emit("assisted_add_to_cart", { product_id: p.id, variant_id: variantId });
    } else {
      btn.setAttribute("data-state", "idle");
      // Surface the error without breaking the page — the user can retry.
      console.warn(`[nubewidgets] addToCart failed for variant ${variantId}:`, result.error);
    }
  });

  return btn;
}

function productRow(p: Product, emit: BlockEmit, overrides: ElementStyles): HTMLElement {
  const sold = p.inStock === false;
  const item = el("div", { class: sold ? "nw-bundle-item sold" : "nw-bundle-item" });
  Object.assign(item.style, styleToHoverVars(overrides[EL.card] ?? {}));

  const info = el("div", { class: "nw-bundle-info" }, [
    el("span", { class: "nw-bundle-name", text: p.title || p.id }),
  ]);

  const mid = el("div", { class: "nw-bundle-mid" });
  const price = el("div", { class: "nw-bundle-price" });
  if (p.price) price.append(el("span", { class: "now", text: p.price }));
  if (p.oldPrice) price.append(el("span", { class: "was", text: p.oldPrice }));
  mid.append(price);

  let variantSelect: HTMLSelectElement | null = null;
  if (sold) {
    mid.append(el("span", { class: "nw-bundle-flag", text: "Sin stock" }));
  } else if (p.variants && p.variants.length) {
    variantSelect = el("select", { class: "nw-bundle-variant", attrs: { "aria-label": `Variante de ${p.title ?? p.id}` } });
    for (const v of p.variants) variantSelect.append(el("option", { text: v.label, attrs: { value: v.id } }));
  }
  if (variantSelect) mid.append(variantSelect);
  info.append(mid);

  let action: HTMLElement;
  if (sold) {
    action = el("button", { class: "nw-bundle-notify", attrs: { type: "button", "aria-label": "Avisarme cuando haya stock" } });
    action.innerHTML = `${SVG.bell}<span>Avísame</span>`;
    action.addEventListener("click", () => emit("block_clicked", { action: "notify_stock", product_id: p.id }));
  } else {
    action = addButton(p, variantSelect, emit);
    Object.assign(action.style, styleToHoverVars(overrides[EL.addBtn] ?? {}));
  }

  item.append(thumb(p), info, action);
  return item;
}

/**
 * Bundle / Cross-sell. Two structural variants share the same markup: `full` (generous cards) and
 * `compact` (dense rows split by hairlines) — the difference is CSS only. Editable atoms (`eyebrow`,
 * `title`, `discount`, `cta`) carry per-element overrides; product rows are data-driven DOM.
 */
export const renderBundleCrossSell: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const overrides = block.element_styles ?? {};
  const products = cfg.products ?? [];
  const compact = block.structural_variant === "compact";

  root.classList.add("nw-bundle", compact ? "nw-bundle-compact" : "nw-bundle-full");

  const headMain = el("div", { class: "nw-bundle-headmain" });
  if (cfg.eyebrow) headMain.append(atom("p", { atomId: "eyebrow", class: "nw-bundle-eyebrow", text: cfg.eyebrow, overrides }));
  headMain.append(atom("strong", { atomId: "title", class: "nw-bundle-title nw-title", text: cfg.title ?? "Sumá estos complementos", overrides }));

  const header = atom("div", { atomId: "header", class: "nw-bundle-head", overrides }, [
    headMain,
    cfg.discountLabel ? nwBadge({ atomId: "discount", class: "nw-bundle-chip", text: cfg.discountLabel, overrides }) : null,
  ]);

  const list = el("div", { class: "nw-bundle-list" }, products.map((p) => productRow(p, emit, overrides)));

  /**
   * "Agregar seleccionados" — adds every in-stock product to the cart sequentially.
   * Emits `assisted_add_to_cart` for each successfully added item.
   */
  const cta = nwButton({
    atomId: "cta",
    class: "nw-bundle-addall",
    text: cfg.ctaText ?? "Agregar seleccionados",
    overrides,
  });

  cta.addEventListener("click", async () => {
    cta.setAttribute("disabled", "true");
    emit("block_clicked", { action: "cta", products: products.map((p) => p.id) });

    const addBtns = Array.from(root.querySelectorAll<HTMLButtonElement>(".nw-bundle-add"));
    const variantSelects = Array.from(root.querySelectorAll<HTMLSelectElement>(".nw-bundle-variant"));
    let selectorIdx = 0;

    for (let i = 0; i < products.length; i++) {
      const block_product = products[i]!;
      const btn = addBtns[i];
      if (block_product.inStock === false) continue;
      if (btn?.getAttribute("data-state") === "added") continue;

      const variantSelect = block_product.variants?.length ? (variantSelects[selectorIdx++] ?? null) : null;
      const variantId = variantSelect?.value ?? (block_product.variants?.[0]?.id ?? block_product.id);

      if (btn) btn.setAttribute("data-state", "loading");
      const result = await addToCart(variantId);

      if (result.ok) {
        if (btn) {
          btn.setAttribute("data-state", "added");
          btn.classList.add("pop");
          window.setTimeout(() => btn.classList.remove("pop"), 420);
        }
        emit("assisted_add_to_cart", { product_id: block_product.id, variant_id: variantId });
      } else {
        if (btn) btn.setAttribute("data-state", "idle");
        console.warn(`[nubewidgets] addToCart (bulk) failed for variant ${variantId}:`, result.error);
      }
    }

    cta.removeAttribute("disabled");
  });
  const foot = el("div", { class: "nw-bundle-foot" }, [cta]);

  root.append(header, list, foot);
};
