import type { PlatformContext } from "./types";
import { addToCart as cartAdd, removeFromCart as cartRemove } from "../cart";

/** Minimal shape of Tiendanube's `window.LS` storefront object. */
interface TiendanubeLS {
  store?: { id?: string | number };
  product?: {
    id?: string | number;
    categories?: Array<{ id?: string | number } | number>;
  };
  category?: { id?: string | number };
  theme?: { code?: string };
  registerOnChangeVariant?: (cb: (variant: { id?: string | number }) => void) => void;
}

function ls(): TiendanubeLS | undefined {
  return typeof window !== "undefined"
    ? (window as unknown as { LS?: TiendanubeLS }).LS
    : undefined;
}

/**
 * Extracts category URL slugs from `<script type="application/ld+json">` breadcrumb data.
 * Tiendanube themes often expose the BreadcrumbList schema even when they do not put
 * category ids on product card elements. Pattern observed in Nubea's product-stickers widget.
 */
function extractJsonLdCategoryHandles(): string[] {
  const handles = new Set<string>();
  try {
    const scripts = document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]');
    for (const el of Array.from(scripts)) {
      try {
        const data = JSON.parse(el.textContent ?? "");
        collectHandlesFromLd(data, handles, 0);
      } catch {
        /* malformed JSON — skip */
      }
    }
  } catch {
    /* DOM access failure — skip */
  }
  return Array.from(handles);
}

function collectHandlesFromLd(node: unknown, out: Set<string>, depth: number): void {
  if (!node || typeof node !== "object" || depth > 6) return;
  const items = (node as Record<string, unknown>).itemListElement;
  if (Array.isArray(items)) {
    for (const item of items) {
      const itemObj = item as Record<string, unknown>;
      const itemRef = itemObj.item;
      const url = typeof itemRef === "string" ? itemRef : (itemRef as Record<string, unknown>)?.["@id"];
      if (typeof url === "string") {
        const handle = urlToHandle(url);
        if (handle) out.add(handle);
      }
    }
  }
  for (const val of Object.values(node as Record<string, unknown>)) {
    collectHandlesFromLd(val, out, depth + 1);
  }
}

function urlToHandle(url: string): string | null {
  try {
    const segments = new URL(url, window.location.origin)
      .pathname
      .split("/")
      .filter(Boolean);
    const last = segments[segments.length - 1];
    return segments.length > 0 && last !== undefined ? last.toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Returns a `PlatformContext` backed by Tiendanube's `window.LS` object.
 * All methods are safe to call before `ready()` resolves — they will return
 * empty/null values until the LS object is populated.
 */
export function createPlatformContext(): PlatformContext {
  return {
    ready(): Promise<boolean> {
      return new Promise((resolve) => {
        if (typeof window === "undefined") {
          resolve(false);
          return;
        }
        if (ls()?.store?.id != null) {
          resolve(true);
          return;
        }
        const deadline = Date.now() + 5_000;
        const iv = setInterval(() => {
          if (ls()?.store?.id != null) {
            clearInterval(iv);
            resolve(true);
          } else if (Date.now() >= deadline) {
            clearInterval(iv);
            resolve(false);
          }
        }, 200);
      });
    },

    getStoreId(): string | null {
      const id = ls()?.store?.id;
      return id != null ? String(id) : null;
    },

    getProductId(): number | null {
      const id = ls()?.product?.id;
      return id != null ? Number(id) : null;
    },

    getCategoryIds(): number[] {
      const catPage = ls()?.category?.id;
      if (catPage != null) return [Number(catPage)];

      const cats = ls()?.product?.categories;
      if (!Array.isArray(cats)) return [];
      return cats
        .map((c) =>
          typeof c === "object" && c !== null
            ? Number((c as { id?: string | number }).id)
            : Number(c),
        )
        .filter((n) => Number.isFinite(n));
    },

    getCategoryHandles(): string[] {
      return extractJsonLdCategoryHandles();
    },

    onVariantChange(cb: (variantId: string) => void): () => void {
      const obj = ls();
      if (typeof obj?.registerOnChangeVariant !== "function") return () => {};
      let active = true;
      obj.registerOnChangeVariant((variant) => {
        if (active && variant?.id != null) {
          cb(String(variant.id));
        }
      });
      return () => {
        active = false;
      };
    },

    getThemeCode(): string | undefined {
      return ls()?.theme?.code;
    },

    addToCart(productId: string, variantId: string | null, quantity = 1) {
      return cartAdd(productId, variantId, quantity);
    },

    removeFromCart(variantId: string) {
      return cartRemove(variantId);
    },
  };
}
