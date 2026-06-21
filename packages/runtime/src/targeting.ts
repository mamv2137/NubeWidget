import type { PageContext, TargetingRule } from "@nube/contracts";

/**
 * Evaluates a client-side targeting rule against the current page context.
 * Returns `true` if the block should render on this page, `false` otherwise.
 *
 * `undefined` rule is treated as `{ type: "all" }` for backwards compatibility
 * — existing blocks without a targeting rule always render.
 */
export function evaluateTargeting(
  rule: TargetingRule | undefined,
  ctx: PageContext,
): boolean {
  if (!rule) return true;
  switch (rule.type) {
    case "all":
      return true;
    case "products":
      return ctx.productId != null && rule.productIds.includes(ctx.productId);
    case "categories": {
      const ids = rule.categoryIds ?? [];
      const handles = rule.categoryHandles ?? [];
      if (ids.length > 0 && ctx.categoryIds.some((id) => ids.includes(id))) return true;
      if (handles.length > 0 && ctx.categoryHandles.some((h) => handles.includes(h.toLowerCase()))) return true;
      return false;
    }
    default: {
      const _exhaustive: never = rule;
      void _exhaustive;
      return false;
    }
  }
}

/** Builds a `PageContext` from individual page data values. */
export function buildPageContext(params: {
  storeId: string;
  productId?: number | null;
  categoryIds: number[];
  categoryHandles: string[];
}): PageContext {
  return params;
}
