import type { ActionSpec } from "@nube/contracts";
import { resolveTemplate, type ActionContext, type ActionHandler, type ActionResult } from "./types";

type EmailAction = Extract<ActionSpec, { type: "email" }>;

/**
 * Sends via Resend when RESEND_API_KEY is set; otherwise records the email as `skipped`
 * (so the run still completes and the intent is logged) — keeps the MVP working without
 * an email provider configured.
 */
export const emailHandler: ActionHandler<EmailAction> = {
  type: "email",
  async execute(action, ctx): Promise<ActionResult> {
    const scope = { event: ctx.event, store_id: ctx.storeId };
    const to = resolveRecipient(action, ctx);
    if (!to) {
      return { status: "skipped", error: "no recipient resolved (merchant email not stored / no lead email)" };
    }

    const subject = resolveTemplate(action.subject, scope);
    const body = resolveTemplate(action.body, scope);
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM ?? "NubeWidgets <onboarding@resend.dev>";

    if (!apiKey) {
      ctx.log.info("email skipped (no RESEND_API_KEY)", { to, subject });
      return { status: "skipped", request: { to, subject }, error: "RESEND_API_KEY not configured" };
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from, to, subject, text: body }),
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      return {
        status: res.ok ? "success" : "failed",
        request: { to, subject },
        response: json,
        error: res.ok ? undefined : `HTTP ${res.status}`,
      };
    } catch (err) {
      return { status: "failed", request: { to, subject }, error: err instanceof Error ? err.message : "send failed" };
    }
  },
};

function resolveRecipient(action: EmailAction, ctx: ActionContext): string | null {
  if (action.to === "custom") return action.customTo ?? null;
  if (action.to === "lead") {
    const email = ctx.event.props?.email;
    return typeof email === "string" ? email : null;
  }
  // "merchant": we don't store the merchant email yet → caller can override via customTo.
  return action.customTo ?? null;
}
