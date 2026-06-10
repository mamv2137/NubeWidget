import { z } from "zod";

/**
 * Plan limits. Only ACTIONABLE events are metered (Design D3); passive views are free.
 */
export const PlanLimits = z.object({
  maxBlocks: z.number().int().positive(),
  maxAutomations: z.number().int().positive(),
  monthlyActionableEvents: z.number().int().positive(),
  monthlyAutomationRuns: z.number().int().positive(),
});
export type PlanLimits = z.infer<typeof PlanLimits>;

/** Metrics that count against a plan period. */
export const UsageMetric = z.enum([
  "blocks",
  "automations",
  "actionable_events",
  "automation_runs",
]);
export type UsageMetric = z.infer<typeof UsageMetric>;

export const PlanKey = z.enum(["free", "starter", "growth"]);
export type PlanKey = z.infer<typeof PlanKey>;

export const Plan = z.object({
  key: PlanKey,
  name: z.string(),
  priceCents: z.number().int().nonnegative(),
  limits: PlanLimits,
});
export type Plan = z.infer<typeof Plan>;
