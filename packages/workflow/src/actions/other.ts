import type { ActionSpec } from "@nube/contracts";
import { eq, and, schema } from "@nube/db";
import { resolveTemplate, type ActionHandler, type ActionResult } from "./types";

type WhatsappLink = Extract<ActionSpec, { type: "whatsapp_link" }>;
type ActivateCoupon = Extract<ActionSpec, { type: "activate_coupon" }>;
type ToggleBlock = Extract<ActionSpec, { type: "toggle_block" }>;

/** Builds a wa.me deep link with a prefilled message (no Business API in MVP). */
export const whatsappLinkHandler: ActionHandler<WhatsappLink> = {
  type: "whatsapp_link",
  async execute(action, ctx): Promise<ActionResult> {
    const phone = action.phone.replace(/[^\d]/g, "");
    const text = encodeURIComponent(resolveTemplate(action.message, { event: ctx.event, store_id: ctx.storeId }));
    const link = `https://wa.me/${phone}?text=${text}`;
    return { status: "success", response: { link } };
  },
};

/** Activates a coupon via Tiendanube — deferred: needs the coupon scope + API client (F6). */
export const activateCouponHandler: ActionHandler<ActivateCoupon> = {
  type: "activate_coupon",
  async execute(action): Promise<ActionResult> {
    return { status: "skipped", request: { couponCode: action.couponCode }, error: "activate_coupon requires Tiendanube coupon scope (F6)" };
  },
};

/** Shows/hides another block instance by flipping its active status. */
export const toggleBlockHandler: ActionHandler<ToggleBlock> = {
  type: "toggle_block",
  async execute(action, ctx): Promise<ActionResult> {
    const rows = await ctx.tx
      .update(schema.blockInstances)
      .set({ status: action.visible ? "active" : "inactive", updatedAt: new Date() })
      .where(and(eq(schema.blockInstances.id, action.targetInstanceId), eq(schema.blockInstances.storeId, ctx.storeId)))
      .returning({ id: schema.blockInstances.id });
    if (rows.length === 0) return { status: "failed", error: "target block not found in this store" };
    return { status: "success", response: { targetInstanceId: action.targetInstanceId, visible: action.visible } };
  },
};
