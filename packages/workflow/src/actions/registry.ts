import type { ActionSpec } from "@nube/contracts";
import type { ActionContext, ActionHandler, ActionResult } from "./types";
import { webhookOutHandler } from "./webhook-out";
import { emailHandler } from "./email";
import { activateCouponHandler, toggleBlockHandler, whatsappLinkHandler } from "./other";

/**
 * Action registry. The engine NEVER branches on action types — it dispatches here.
 * Adding an action = register its handler. (Design: pluggable action registry.)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const HANDLERS: Record<ActionSpec["type"], ActionHandler<any>> = {
  webhook_out: webhookOutHandler,
  email: emailHandler,
  whatsapp_link: whatsappLinkHandler,
  activate_coupon: activateCouponHandler,
  toggle_block: toggleBlockHandler,
};

export async function dispatchAction(action: ActionSpec, ctx: ActionContext): Promise<ActionResult> {
  const handler = HANDLERS[action.type];
  if (!handler) {
    return { status: "failed", error: `unknown action type: ${action.type}` };
  }
  try {
    return await handler.execute(action, ctx);
  } catch (err) {
    return { status: "failed", error: err instanceof Error ? err.message : "action threw" };
  }
}

export { HANDLERS };
