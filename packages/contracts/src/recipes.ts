import { z } from "zod";
import { DurationSeconds } from "./common";
import { StorefrontEventType } from "./events";
import { ActionSpec } from "./actions";

/**
 * Declarative recipe spec interpreted by the generic workflow engine (Design D5).
 * No per-recipe code: a recipe is data. A store enables one by creating an automation
 * that references a recipe `key` with optional config overrides.
 */

export const RecipeKey = z.string().regex(/^[a-z][a-z0-9-]*$/);
export type RecipeKey = z.infer<typeof RecipeKey>;

/**
 * Trigger kinds:
 * - immediate: fire when `event` occurs (optionally requiring conditions).
 * - absence:   fire when `event` occurs but `unless` event does NOT occur within `within`.
 * - aggregate: fire when `event` occurs at least `count` times within `within`
 *              (optionally requiring no `unless` conversion).
 */
export const RecipeTrigger = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("immediate"),
    event: StorefrontEventType,
  }),
  z.object({
    kind: z.literal("absence"),
    event: StorefrontEventType,
    unless: StorefrontEventType,
    within: DurationSeconds,
  }),
  z.object({
    kind: z.literal("aggregate"),
    event: StorefrontEventType,
    count: z.number().int().min(2),
    within: DurationSeconds,
    unless: StorefrontEventType.optional(),
  }),
]);
export type RecipeTrigger = z.infer<typeof RecipeTrigger>;

/** Optional extra gate evaluated against the triggering event's props. */
export const RecipeCondition = z.object({
  path: z.string(),
  op: z.enum(["exists", "eq", "neq"]),
  value: z.unknown().optional(),
});
export type RecipeCondition = z.infer<typeof RecipeCondition>;

export const RecipeSpec = z.object({
  key: RecipeKey,
  name: z.string(),
  description: z.string().optional(),
  trigger: RecipeTrigger,
  conditions: z.array(RecipeCondition).default([]),
  actions: z.array(ActionSpec).min(1),
});
export type RecipeSpec = z.infer<typeof RecipeSpec>;

export const AutomationStatus = z.enum(["active", "paused"]);
export type AutomationStatus = z.infer<typeof AutomationStatus>;

export const AutomationRunStatus = z.enum(["running", "completed", "failed"]);
export type AutomationRunStatus = z.infer<typeof AutomationRunStatus>;
