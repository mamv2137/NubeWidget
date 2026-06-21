/**
 * Storefront cart API for Tiendanube themes.
 *
 * Tiendanube stores accept cart-add requests via a POST to the checkout URL
 * (e.g. `/comprar/` for Spanish-language stores). The endpoint is taken from
 * the page's `#product_form` action attribute when available, falling back to
 * the store origin plus `/comprar/`.
 *
 * Field mapping (verified by inspecting the live Tiendanube Baires theme):
 *   - `add_to_cart` — variant ID (numeric string)
 *   - `quantity`    — quantity (integer string)
 *
 * After a successful add the theme's JS event bus is notified so the mini-cart
 * counter and drawer stay in sync with the actual cart state.
 */

export interface CartAddResult {
  ok: boolean;
  /** Human-readable reason on failure; undefined on success. */
  error?: string;
}

/** Shape of the Tiendanube LS global that is relevant for cart UI updates. */
interface LSGlobal {
  trigger?: (event: string, data?: unknown) => void;
  events?: { productAddedToCart?: string };
  refreshTotals?: (cart: unknown) => void;
  updateCart?: (cart: unknown, showMiniCart?: boolean) => void;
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
 * 1. The `action` attribute of the page's product form — always present on PDPs
 *    and always correctly set to the store's localized checkout URL.
 * 2. Fallback: `<origin>/comprar/` which is the default for Spanish-language
 *    stores (Argentina, Mexico). Portuguese-language Nuvemshop stores also use
 *    the same path.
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
 * After a cart mutation completes, fire the theme's `productAddedToCart` event
 * so the mini-cart counter and any open drawers refresh without a page reload.
 *
 * We then attempt a lightweight GET to `/api/v1/cart` (Tiendanube's JSON cart
 * endpoint) so we can pass real cart data to `LS.refreshTotals` / `LS.updateCart`.
 * If that request fails we still fire the bare event which is enough to update
 * the visible item counter in most themes.
 */
async function notifyThemeCartAdded(): Promise<void> {
  const LS = lsGlobal();
  if (!LS) return;

  const eventName = LS.events?.productAddedToCart ?? "productAddedToCart";

  try {
    const res = await fetch("/api/v1/cart", {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const cart = (await res.json()) as unknown;
      LS.refreshTotals?.(cart);
      LS.updateCart?.(cart, false);
    }
  } catch {
    // Ignore — the bare event below is enough for counter updates
  }

  LS.trigger?.(eventName, {});
}

/**
 * Adds a variant to the cart using Tiendanube's checkout endpoint.
 *
 * The function POSTs `add_to_cart=<variantId>&quantity=<n>` to the store's
 * checkout URL and then triggers a theme UI refresh. A `{ ok: true }` result
 * means the server accepted the request (status 2xx / redirect); anything else
 * is an error with a short reason string.
 */
export async function addToCart(variantId: string, quantity = 1): Promise<CartAddResult> {
  const cartUrl = detectCartUrl();
  if (!cartUrl) return { ok: false, error: "cart_url_not_found" };

  try {
    const body = new URLSearchParams();
    body.set("add_to_cart", variantId);
    body.set("quantity", String(quantity));

    const res = await fetch(cartUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    // Tiendanube responds with the checkout page HTML on success; the fetch
    // follows the redirect automatically so `res.ok` (200) signals success.
    if (res.ok) {
      await notifyThemeCartAdded();
      return { ok: true };
    }

    if (res.status === 422) return { ok: false, error: "out_of_stock" };
    if (res.status === 404) return { ok: false, error: "variant_not_found" };
    return { ok: false, error: `http_${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "network_error" };
  }
}

/**
 * Removes a variant from the cart.
 *
 * Uses the same checkout URL with an `remove_item=<variantId>` body field.
 * This mirrors how Tiendanube's own theme JS removes items.
 */
export async function removeFromCart(variantId: string): Promise<CartAddResult> {
  const cartUrl = detectCartUrl();
  if (!cartUrl) return { ok: false, error: "cart_url_not_found" };

  try {
    const body = new URLSearchParams();
    body.set("remove_item", variantId);

    const res = await fetch(cartUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    return { ok: res.ok, error: res.ok ? undefined : `http_${res.status}` };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "network_error" };
  }
}
