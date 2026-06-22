/**
 * Storefront cart API for Tiendanube themes.
 *
 * Tiendanube's AJAX cart endpoint is the product-form action URL (`/comprar/`
 * for Spanish-language stores). Sending `X-Requested-With: XMLHttpRequest`
 * switches the response from an HTML redirect to JSON.
 *
 * Adding `add_to_cart_enhanced=1` to the body activates the richer response
 * format that includes the full cart object and rendered HTML fragments — the
 * same data `LS.updateCartEnhanced` expects to refresh the header counter and
 * mini-cart drawer without a page reload.
 *
 * Verified field mapping (live Tiendanube Baires theme, June 2026):
 *   - `add_to_cart`          — **product** ID (NOT the variant ID)
 *   - `variation_id`         — variant/variation ID (omit for products with no variants)
 *   - `quantity`             — quantity (integer string)
 *   - `add_to_cart_enhanced` — set to "1" to receive full cart data in the response
 *
 * Success JSON shape:
 *   `{ success: true, cart: {...}, quantity_added: n, html_cart_items: "...", ... }`
 * Error JSON shape:
 *   `{ success: false, error_code: "out_of_stock", errors: [] }`
 */

export interface CartAddResult {
  ok: boolean;
  /** Human-readable reason on failure; undefined on success. */
  error?: string;
}

interface CartEnhancedResponse {
  success: boolean;
  error_code?: string;
  cart?: {
    total_short?: string;
    products?: { quantity: number; id: number }[];
    checkout_enabled?: boolean;
    [key: string]: unknown;
  };
  html_cart_items?: string;
  html_notification_related_products?: string;
  html_notification_cross_selling?: string;
  [key: string]: unknown;
}

interface LSGlobal {
  trigger?: (event: string, data?: unknown) => void;
  events?: { productAddedToCart?: string };
  refreshTotals?: (response: unknown) => void;
  updateCart?: (cart: unknown, showMiniCart?: boolean) => void;
  updateCartEnhanced?: (
    cart: unknown,
    showCartModal?: boolean,
    openedFromModal?: boolean,
    htmlCartItems?: string,
    htmlRelatedProducts?: string,
    htmlCrossSelling?: string,
  ) => void;
}

function lsGlobal(): LSGlobal | undefined {
  return typeof window !== "undefined"
    ? (window as unknown as { LS?: LSGlobal }).LS
    : undefined;
}

/**
 * Detect the cart/checkout POST URL for the current Tiendanube store.
 *
 * Priority:
 * 1. The `action` attribute of `#product_form` — always present on PDPs.
 * 2. Any form whose action contains `/comprar/` or `/checkout/`.
 * 3. Fallback: `<origin>/comprar/` for Spanish-language stores.
 */
function detectCartUrl(): string {
  if (typeof document === "undefined") return "";

  const form = document.querySelector<HTMLFormElement>(
    '#product_form, form[action*="/comprar/"], form[action*="/checkout/"], form[data-store]',
  );
  if (form?.action) return form.action;

  return `${window.location.origin}/comprar/`;
}

/**
 * Notify the theme that a cart add occurred. Uses the enhanced response data
 * (cart object + rendered HTML) so the header counter and mini-cart drawer
 * update immediately without a page reload.
 */
function notifyThemeCartAdded(response: CartEnhancedResponse): void {
  const LS = lsGlobal();
  if (!LS) return;

  if (response.cart) {
    if (typeof LS.updateCartEnhanced === "function") {
      LS.updateCartEnhanced(
        response.cart,
        false,
        false,
        response.html_cart_items ?? "",
        response.html_notification_related_products ?? "",
        response.html_notification_cross_selling ?? "",
      );
    } else {
      LS.updateCart?.(response.cart, false);
    }
    LS.refreshTotals?.(response);
  }

  const eventName = LS.events?.productAddedToCart ?? "productAddedToCart";
  LS.trigger?.(eventName, response);
}

/**
 * Adds a product variant to the cart using Tiendanube's checkout endpoint.
 *
 * @param productId  - Tiendanube product ID (`add_to_cart` field).
 * @param variantId  - Selected variant/variation ID (`variation_id` field).
 *                    Pass `null` for products that have no variants.
 * @param quantity   - Quantity to add (defaults to 1).
 */
export async function addToCart(
  productId: string,
  variantId: string | null,
  quantity = 1,
): Promise<CartAddResult> {
  const cartUrl = detectCartUrl();
  if (!cartUrl) return { ok: false, error: "cart_url_not_found" };

  try {
    const body = new URLSearchParams();
    body.set("add_to_cart", productId);
    if (variantId) body.set("variation_id", variantId);
    body.set("quantity", String(quantity));
    body.set("add_to_cart_enhanced", "1");

    const res = await fetch(cartUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        // Without this header, Tiendanube returns an HTML redirect instead of JSON.
        "X-Requested-With": "XMLHttpRequest",
      },
      body: body.toString(),
    });

    if (!res.ok) {
      return { ok: false, error: `http_${res.status}` };
    }

    const data = (await res.json()) as CartEnhancedResponse;

    if (!data.success) {
      return { ok: false, error: data.error_code ?? "unknown" };
    }

    notifyThemeCartAdded(data);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "network_error" };
  }
}

/**
 * Removes a cart item by its variant ID.
 *
 * Uses the same checkout endpoint with a `remove_item=<variantId>` body field,
 * mirroring how Tiendanube's own theme JS removes items.
 */
export async function removeFromCart(variantId: string): Promise<CartAddResult> {
  const cartUrl = detectCartUrl();
  if (!cartUrl) return { ok: false, error: "cart_url_not_found" };

  try {
    const body = new URLSearchParams();
    body.set("remove_item", variantId);

    const res = await fetch(cartUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: body.toString(),
    });

    if (!res.ok) {
      return { ok: false, error: `http_${res.status}` };
    }

    const data = (await res.json()) as { success: boolean; error_code?: string };
    return data.success
      ? { ok: true }
      : { ok: false, error: data.error_code ?? "unknown" };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "network_error" };
  }
}
