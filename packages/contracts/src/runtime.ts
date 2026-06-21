import { z } from "zod";
import { BlockInstance, BlockKey } from "./blocks";
import { PlacementLocation, RenderMode, StoreId, TiendanubeStoreId } from "./common";
import { ThemeTokens, PartialThemeTokens } from "./theme";
import { ElementStyles } from "./style";
import { TargetingRuleSchema } from "./targeting";

/**
 * Contract between the storefront runtime and the `/runtime/v1/config` edge endpoint.
 * The runtime only knows the Tiendanube store id (Tiendanube injects it as `?store=` on
 * the loader script), so the request carries the TN store id and the endpoint resolves it
 * to the internal store. The response echoes the internal `storeId` for event attribution.
 */

export const RuntimeConfigRequest = z.object({
  /** Tiendanube store id from the loader's `?store=` query param. */
  store: TiendanubeStoreId,
  location: PlacementLocation,
  product_id: z.string().optional(),
  /** provided client-side for category/tag matching when available. */
  categories: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
});
export type RuntimeConfigRequest = z.infer<typeof RuntimeConfigRequest>;

/** A single block ready to mount on the storefront. */
export const RenderableBlock = z.object({
  instance_id: z.string(),
  definition_key: BlockKey,
  structural_variant: z.string(),
  theme: ThemeTokens,
  config: z.record(z.string(), z.unknown()),
  /** sparse per-element style overrides, keyed by atom id (atomic widget system). */
  element_styles: ElementStyles.optional(),
  /** optional CSS selector for the placement anchor; runtime falls back to defaults. */
  anchor: z.string().optional(),
  /** how the runtime presents the block; defaults to inline (today's behavior). */
  render_mode: RenderMode.default("inline"),
  priority: z.number().int(),
  /**
   * Optional client-side targeting rule. When absent the block renders unconditionally
   * (equivalent to `{ type: "all" }`). Used by the runtime to filter blocks after the
   * grid observer detects new page content without a fresh API call.
   */
  targeting: TargetingRuleSchema.optional(),
});
export type RenderableBlock = z.infer<typeof RenderableBlock>;

export const RuntimeConfigResponse = z.object({
  /** internal store id (uuid) — used by the runtime as the event `store_id`. */
  storeId: StoreId,
  location: PlacementLocation,
  /** absolute URL of the ingestion endpoint so the loader needs no build-time config. */
  ingestUrl: z.string().url(),
  /** store-theme (brand) layer of the token cascade; null until the analyzer fills it. */
  storeTheme: PartialThemeTokens.nullish(),
  blocks: z.array(RenderableBlock),
});
export type RuntimeConfigResponse = z.infer<typeof RuntimeConfigResponse>;

/** Re-export for convenience to runtime consumers. */
export { BlockInstance };
