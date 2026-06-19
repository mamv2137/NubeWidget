import type { StyleProps } from "@nube/contracts";
import { createVarColorResolver, stylePropsToCss } from "../resolve-element";
import { styleToHoverVars } from "../resolve-hover";

export { styleToHoverVars, resolveElementHoverVars } from "../resolve-hover";

/** Storefront atom styles: role refs → var(--nw-*), hover → --nw-hover-* vars. */
export function styleToCss(s: StyleProps): Record<string, string> {
  const resolveColor = createVarColorResolver();
  const css = stylePropsToCss(s, resolveColor);
  if (css.background) css.backgroundColor = css.background;
  return { ...css, ...styleToHoverVars(s) };
}

export function resolveColor(value: string): string {
  return createVarColorResolver()(value);
}
