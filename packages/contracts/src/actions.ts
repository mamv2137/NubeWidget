import { z } from "zod";
import { BlockKey } from "./blocks";

/**
 * Action specs. This is a discriminated union by `type`. The workflow engine never
 * branches on these directly — it dispatches to the action registry (@nube/workflow),
 * where each handler owns its input schema. This union is the shared contract used to
 * persist/validate automation configs and to type the dashboard forms.
 *
 * Adding an action = add a member here + register a handler. Nothing else changes.
 */

export const ActionType = z.enum([
  "webhook_out",
  "email",
  "whatsapp_link",
  "activate_coupon",
  "toggle_block",
]);
export type ActionType = z.infer<typeof ActionType>;

export const WebhookOutAction = z.object({
  type: z.literal("webhook_out"),
  url: z.string().url(),
  method: z.enum(["POST", "PUT"]).default("POST"),
  headers: z.record(z.string(), z.string()).optional(),
  /** template-able payload; `{{ }}` tokens resolved from run context by the handler. */
  payloadTemplate: z.record(z.string(), z.unknown()).optional(),
});

export const EmailAction = z.object({
  type: z.literal("email"),
  to: z.enum(["lead", "merchant", "custom"]).default("merchant"),
  customTo: z.string().email().optional(),
  subject: z.string(),
  body: z.string(),
});

export const WhatsappLinkAction = z.object({
  type: z.literal("whatsapp_link"),
  /** E.164 number; the handler builds a wa.me link with the prefilled message. */
  phone: z.string().regex(/^\+?[1-9]\d{6,14}$/),
  message: z.string(),
});

export const ActivateCouponAction = z.object({
  type: z.literal("activate_coupon"),
  couponCode: z.string().min(1),
});

export const ToggleBlockAction = z.object({
  type: z.literal("toggle_block"),
  targetInstanceId: z.string().uuid(),
  visible: z.boolean(),
});

export const ActionSpec = z.discriminatedUnion("type", [
  WebhookOutAction,
  EmailAction,
  WhatsappLinkAction,
  ActivateCouponAction,
  ToggleBlockAction,
]);
export type ActionSpec = z.infer<typeof ActionSpec>;

/** Result recorded per executed action. */
export const ActionExecutionStatus = z.enum(["success", "failed", "skipped"]);
export type ActionExecutionStatus = z.infer<typeof ActionExecutionStatus>;

/** Used by toggle_block to reference catalog blocks in dashboard helpers. */
export { BlockKey };
