import type { CartAddResult } from "../cart";

/**
 * Abstract interface for platform-specific storefront context.
 * The concrete implementation reads Tiendanube's `window.LS` object and JSON-LD
 * metadata; callers (runtime, observer) interact only with this interface.
 */
export interface PlatformContext {
  /** Resolves when the platform store object is available (or times out). */
  ready(): Promise<boolean>;
  /** Tiendanube numeric store id as a string, or null if unavailable. */
  getStoreId(): string | null;
  /** Current product id (PDP context), or null on non-PDP pages. */
  getProductId(): number | null;
  /** Category ids from the current page context (PDP product categories or current category page). */
  getCategoryIds(): number[];
  /**
   * Category handles/slugs for the current page, extracted from JSON-LD `itemListElement`
   * breadcrumbs. Useful when the theme does not expose category ids on listing cards.
   */
  getCategoryHandles(): string[];
  /**
   * Subscribe to variant selection changes. Returns an unsubscribe function.
   * No-ops and returns a no-op on pages where variant change events are unavailable.
   */
  onVariantChange(cb: (variantId: string) => void): () => void;
  /** Tiendanube theme code (e.g. "Editorial", "Wanda"), or undefined if unavailable. */
  getThemeCode(): string | undefined;
  /**
   * Adds a product to the cart via Tiendanube's checkout endpoint.
   * @param productId  - Tiendanube product ID (`add_to_cart` field).
   * @param variantId  - Selected variant/variation ID (`variation_id` field).
   *                     Pass `null` for products that have no variants.
   * @param quantity   - Quantity to add (defaults to 1).
   */
  addToCart(productId: string, variantId: string | null, quantity?: number): Promise<CartAddResult>;
  /**
   * Removes a variant from the cart.
   */
  removeFromCart(variantId: string): Promise<CartAddResult>;
}
