import type { ActionSpec } from "@nube/contracts";
import { resolveTemplate, type ActionContext, type ActionHandler, type ActionResult } from "./types";

type WebhookOut = Extract<ActionSpec, { type: "webhook_out" }>;

export const webhookOutHandler: ActionHandler<WebhookOut> = {
  type: "webhook_out",
  async execute(action, ctx): Promise<ActionResult> {
    const scope = { event: ctx.event, store_id: ctx.storeId };
    const payload = resolveTemplate(action.payloadTemplate ?? { event: ctx.event.type, props: ctx.event.props }, scope);
    const headers = resolveTemplate({ "content-type": "application/json", ...(action.headers ?? {}) }, scope);
    const url = resolveTemplate(action.url, scope);

    try {
      const res = await fetch(url, { method: action.method, headers, body: JSON.stringify(payload) });
      const text = await res.text().catch(() => "");
      return {
        status: res.ok ? "success" : "failed",
        request: { url, method: action.method, payload },
        response: { status: res.status, body: text.slice(0, 500) },
        error: res.ok ? undefined : `HTTP ${res.status}`,
      };
    } catch (err) {
      return { status: "failed", request: { url, method: action.method }, error: err instanceof Error ? err.message : "request failed" };
    }
  },
};
