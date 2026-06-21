import { z } from "zod";
import { PlacementAnchor } from "./anchors";
import { BlockInstanceStatus, BlockKey, PlacementRules } from "./blocks";
import { PlacementLocation, RenderMode } from "./common";
import { ThemeTokens } from "./theme";
import { ElementStyles } from "./style";
import { StorefrontEventType } from "./events";
import { RecipeKey } from "./recipes";
import { ActionSpec } from "./actions";
import { UsageMetric } from "./plans";
import { TargetingRuleSchema } from "./targeting";

/**
 * Dashboard API DTOs. Request bodies are validated server-side against these; the
 * dashboard derives form types from the same schemas (single source of truth).
 */

export const CreateBlockInstanceInput = z.object({
  definition_key: BlockKey,
  name: z.string().min(1).max(80),
  /** preset id from the definition; server resolves it to a full valid config. */
  preset: z.string().min(1),
});
export type CreateBlockInstanceInput = z.infer<typeof CreateBlockInstanceInput>;

export const UpdateBlockInstanceInput = z.object({
  name: z.string().min(1).max(80).optional(),
  status: BlockInstanceStatus.optional(),
  structural_variant: z.string().optional(),
  theme: ThemeTokens.optional(),
  /** validated against the block definition's own schema server-side. */
  config: z.record(z.string(), z.unknown()).optional(),
  /** sparse per-element style overrides (atomic widget system). */
  element_styles: ElementStyles.optional(),
});
export type UpdateBlockInstanceInput = z.infer<typeof UpdateBlockInstanceInput>;

export const UpsertPlacementInput = z.object({
  location: PlacementLocation,
  rules: PlacementRules,
  anchor: PlacementAnchor,
  render_mode: RenderMode.default("inline"),
  priority: z.number().int().default(0),
  enabled: z.boolean().default(true),
  /** optional client-side targeting rule; null removes any existing rule. */
  targeting: TargetingRuleSchema.nullish(),
});
export type UpsertPlacementInput = z.infer<typeof UpsertPlacementInput>;

export const UpdatePlacementInput = z.object({
  anchor: PlacementAnchor,
  render_mode: RenderMode.optional(),
  priority: z.number().int().optional(),
  enabled: z.boolean().optional(),
  /** optional client-side targeting rule; null removes any existing rule. */
  targeting: TargetingRuleSchema.nullish(),
});
export type UpdatePlacementInput = z.infer<typeof UpdatePlacementInput>;

export const CreateAutomationInput = z.object({
  recipe_key: RecipeKey,
  block_instance_id: z.string().uuid().optional(),
  /** optional overrides on top of the catalog recipe (e.g. action target, window). */
  actionsOverride: z.array(ActionSpec).optional(),
  config: z.record(z.string(), z.unknown()).optional(),
});
export type CreateAutomationInput = z.infer<typeof CreateAutomationInput>;

export const MetricsQuery = z.object({
  block_instance_id: z.string().uuid().optional(),
  from: z.string().date(),
  to: z.string().date(),
});
export type MetricsQuery = z.infer<typeof MetricsQuery>;

export const MetricsPoint = z.object({
  day: z.string().date(),
  event_type: StorefrontEventType,
  count: z.number().int().nonnegative(),
});
export type MetricsPoint = z.infer<typeof MetricsPoint>;

export const UsageSummary = z.object({
  period: z.string(), // YYYY-MM
  items: z.array(
    z.object({
      metric: UsageMetric,
      used: z.number().int().nonnegative(),
      limit: z.number().int().nonnegative(),
    }),
  ),
});
export type UsageSummary = z.infer<typeof UsageSummary>;

/** Standard API error envelope. */
export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
