import type { RenderFn } from "./dom";
import { WIDGET_REGISTRY, getRenderer, getWidgetCssForKey } from "./registry";

/** @deprecated Import from ./registry. */
export const RENDERERS: Record<string, RenderFn> = Object.fromEntries(
  Object.entries(WIDGET_REGISTRY).map(([k, v]) => [k, v.render]),
);

export { getRenderer, WIDGET_REGISTRY, getWidgetCssForKey };
export type { RenderFn, BlockEmit } from "./dom";
