import type { PlacementLocation, RuntimeConfigResponse } from "@nube/contracts";

/** Baked at build time (esbuild define). Absolute API base, or "" to derive from script src. */
declare const __NUBE_BASE__: string;

/**
 * Tiny loader registered via the Tiendanube Partners Portal (served as /rt/loader.js).
 * Tiendanube injects it with `?store=<id>`. It detects the page context, asks the config
 * endpoint what to render, and ONLY then lazy-loads the heavier runtime bundle. Zero deps.
 */

/**
 * Finds this loader's own URL. Tiendanube injects it with `?store=<id>` appended and may
 * serve it from its CDN (apps-scripts.tiendanube.com), possibly async — so document.currentScript
 * can be null and the host/path are not ours. We locate the script tag that carries a `store`
 * query param (Tiendanube only adds it to ours) and read the store id from there.
 */
function findLoaderUrl(): URL | null {
  const cs = document.currentScript;
  if (cs instanceof HTMLScriptElement && cs.src) {
    try {
      const u = new URL(cs.src, location.href);
      if (u.searchParams.get("store")) return u;
    } catch {
      /* ignore */
    }
  }
  for (const s of Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]"))) {
    try {
      const u = new URL(s.src, location.href);
      if (u.searchParams.get("store")) return u;
    } catch {
      /* ignore */
    }
  }
  return null;
}

function detectLocation(params: URLSearchParams): PlacementLocation | null {
  const forced = params.get("location");
  if (forced === "pdp" || forced === "cart") return forced;

  const path = location.pathname.toLowerCase();
  if (/(\/cart|\/carrito|\/carrinho)/.test(path) || document.querySelector("[data-store='cart'], .js-cart")) {
    return "cart";
  }
  const productMeta = document.querySelector("meta[property='og:type']");
  const isProduct =
    productMeta?.getAttribute("content") === "product" ||
    document.querySelector(
      "[data-nubesdk-slot='after_product_description'], [data-nubesdk-slot], [data-store^='product-info'], [data-store='product-info'], .js-product-form, [data-component='product']",
    );
  if (isProduct) return "pdp";
  return null;
}

function detectProductId(params: URLSearchParams): string | undefined {
  const forced = params.get("product_id");
  if (forced) return forced;
  const ls = (window as unknown as { LS?: { product?: { id?: string | number }; productId?: string | number } }).LS;
  const fromLs = ls?.product?.id ?? ls?.productId;
  if (fromLs != null) return String(fromLs);
  const attr = document.querySelector("[data-nube-product]")?.getAttribute("data-nube-product");
  return attr ?? undefined;
}

(function boot() {
  try {
    const src = findLoaderUrl();
    if (!src) {
      console.warn("[nubewidgets] loader: could not find its own script (no ?store param)");
      return;
    }
    // Use the baked API base if present (Tiendanube may re-host the loader on its CDN);
    // otherwise derive it from the script's own origin (works for local/manual injection).
    const origin = __NUBE_BASE__ || src.origin;
    const store = src.searchParams.get("store");
    if (!store) return;

    const loc = detectLocation(src.searchParams);
    if (!loc) return; // unknown page context — nothing to render

    const productId = detectProductId(src.searchParams);
    const qs = new URLSearchParams({ store, location: loc });
    if (productId) qs.set("product_id", productId);

    fetch(`${origin}/runtime/v1/config?${qs.toString()}`, { credentials: "omit" })
      .then((r) => (r.ok ? (r.json() as Promise<RuntimeConfigResponse>) : null))
      .then((response) => {
        if (!response || !response.blocks?.length) return;
        window.__NUBE_BOOT__ = { response, productId };
        const rt = document.createElement("script");
        rt.src = `${origin}/rt/runtime.js`;
        rt.async = true;
        document.head.appendChild(rt);
      })
      .catch(() => {
        /* never break the storefront */
      });
  } catch {
    /* swallow: the storefront must never break because of us */
  }
})();
