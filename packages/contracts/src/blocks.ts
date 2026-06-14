import { z } from "zod";
import { PlacementAnchor } from "./anchors";
import { PlacementLocation, RenderMode, Uuid } from "./common";
import { StorefrontEventType } from "./events";
import { ThemeTokens } from "./theme";
import { ElementStyles } from "./style";

/**
 * Block-related contracts shared by the catalog, dashboard editor and runtime.
 * The per-block CONFIG SHAPE is owned by each block definition (in @nube/blocks)
 * as its own Zod schema; here we define the cross-cutting envelope only.
 */

/** Stable identifier of a block definition in the catalog registry. */
export const BlockKey = z.string().regex(/^[a-z][a-z0-9-]*$/);
export type BlockKey = z.infer<typeof BlockKey>;

export const BlockInstanceStatus = z.enum(["active", "inactive"]);
export type BlockInstanceStatus = z.infer<typeof BlockInstanceStatus>;

/** A targeting condition for a placement rule. */
export const PlacementCondition = z.object({
  type: z.enum(["product", "category", "tag"]),
  op: z.enum(["in", "not_in"]).default("in"),
  values: z.array(z.string()).min(1),
});
export type PlacementCondition = z.infer<typeof PlacementCondition>;

export const PlacementRules = z.object({
  /** How to combine conditions; empty conditions => applies everywhere in location. */
  match: z.enum(["all", "any"]).default("all"),
  conditions: z.array(PlacementCondition).default([]),
});
export type PlacementRules = z.infer<typeof PlacementRules>;

export const Placement = z.object({
  id: Uuid,
  block_instance_id: Uuid,
  location: PlacementLocation,
  rules: PlacementRules,
  /** CSS selector override; null = automatic theme defaults. */
  anchor: PlacementAnchor,
  /** how the placement is presented; `inline` defers position to the anchor/slot. */
  render_mode: RenderMode.default("inline"),
  priority: z.number().int().default(0),
  enabled: z.boolean().default(true),
});
export type Placement = z.infer<typeof Placement>;

/**
 * Definition metadata as exposed by the catalog. The concrete `config` payload of
 * an instance is validated against the definition's own schema at the edge of the
 * system; here it is opaque so contracts stay decoupled from block internals.
 */
export const BlockDefinitionMeta = z.object({
  key: BlockKey,
  name: z.string(),
  version: z.string(),
  description: z.string().optional(),
  supportedPlacements: z.array(PlacementLocation).min(1),
  structuralVariants: z.array(z.string()).min(1),
  emittedEvents: z.array(StorefrontEventType),
});
export type BlockDefinitionMeta = z.infer<typeof BlockDefinitionMeta>;

/** A configured block belonging to a store. `config` is block-specific (opaque here). */
export const BlockInstance = z.object({
  id: Uuid,
  definition_key: BlockKey,
  name: z.string(),
  status: BlockInstanceStatus,
  structural_variant: z.string(),
  theme: ThemeTokens,
  config: z.record(z.string(), z.unknown()),
  element_styles: ElementStyles.optional(),
});
export type BlockInstance = z.infer<typeof BlockInstance>;
