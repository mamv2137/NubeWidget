import { z } from "zod";

/**
 * Client-side targeting rules evaluated by the storefront runtime against the current
 * page context. These rules are evaluated in the browser (after the API returns the block)
 * to allow re-evaluation by the grid observer when the page updates dynamically — e.g.
 * infinite scroll, AJAX filter updates on PLPs.
 *
 * This is complementary to the server-side `PlacementRules` (which filter which blocks
 * the API returns at all). Client-side targeting unlocks:
 * - Category handles extracted from JSON-LD (not available as URL params at load time)
 * - Re-evaluation when new product cards appear in the DOM
 */
export const TargetingRuleSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("all") }),
  z.object({
    type: z.literal("products"),
    productIds: z.array(z.number()),
  }),
  z.object({
    type: z.literal("categories"),
    categoryIds: z.array(z.number()).optional(),
    categoryHandles: z.array(z.string()).optional(),
  }),
]);
export type TargetingRule = z.infer<typeof TargetingRuleSchema>;

/**
 * Current page context assembled by the runtime from the platform context
 * (Tiendanube `window.LS` + JSON-LD). Passed to `evaluateTargeting`.
 */
export interface PageContext {
  storeId: string;
  productId?: number | null;
  categoryIds: number[];
  categoryHandles: string[];
}
