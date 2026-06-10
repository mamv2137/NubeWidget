import type { RenderFn } from "./dom";
import { renderBundleCrossSell } from "./bundle-cross-sell";
import { renderTrustBenefits } from "./trust-benefits";
import { renderLeadCapture } from "./lead-capture";

/** key → render function. Adding a block = register its renderer here (registry-driven). */
export const RENDERERS: Record<string, RenderFn> = {
  "bundle-cross-sell": renderBundleCrossSell,
  "trust-benefits": renderTrustBenefits,
  "lead-capture": renderLeadCapture,
};

export function getRenderer(key: string): RenderFn | undefined {
  return RENDERERS[key];
}

export type { RenderFn, BlockEmit } from "./dom";
