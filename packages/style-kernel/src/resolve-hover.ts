import type { ElementStyles, StyleProps } from "@nube/contracts";
import { createRoleColorResolver, createVarColorResolver, getElementOverride } from "./resolve-element";
import type { ResolvedTheme } from "./resolve-theme";

/** Storefront: hover StyleProps → --nw-hover-* CSS custom properties. */
export function styleToHoverVars(s: StyleProps): Record<string, string> {
  const h = s.hover;
  if (!h) return {};
  const resolveColor = createVarColorResolver();
  const vars: Record<string, string> = {};
  if (h.background) {
    vars["--nw-hover-bg"] = h.background === "transparent" ? "transparent" : resolveColor(h.background);
  }
  if (h.textColor) vars["--nw-hover-color"] = resolveColor(h.textColor);
  if (h.background || h.textColor) vars["--nw-hover-filter"] = "none";
  return vars;
}

/** Hover vars for an element id (storefront). */
export function resolveElementHoverVars(
  elementId: string,
  overrides: ElementStyles | undefined,
): Record<string, string> {
  const override = getElementOverride(elementId, overrides);
  if (!override?.hover) return {};
  return styleToHoverVars({ hover: override.hover });
}

/** SDK: layer-4 hover overrides → concrete CSS values. */
export function resolveElementHoverStyle(
  elementId: string,
  overrides: ElementStyles | undefined,
  theme: ResolvedTheme,
): Record<string, string> {
  const hover = getElementOverride(elementId, overrides)?.hover;
  if (!hover) return {};
  const resolveColor = createRoleColorResolver(theme);
  const merged: Record<string, string> = {};
  if (hover.background) merged.backgroundColor = resolveColor(hover.background);
  if (hover.textColor) merged.color = resolveColor(hover.textColor);
  return merged;
}

/** SDK: merge base style + hover vars + nested &:hover for Emotion-style hosts. */
export function sdkStyleWithHover(
  base: Record<string, string>,
  hover: Record<string, string>,
): Record<string, string | Record<string, string>> {
  const out: Record<string, string | Record<string, string>> = { ...base };
  if (hover.backgroundColor) out["--nw-hover-bg"] = hover.backgroundColor;
  if (hover.color) out["--nw-hover-color"] = hover.color;
  if (hover.backgroundColor || hover.color) out["--nw-hover-filter"] = "none";

  const pseudo: Record<string, string> = {};
  if (hover.backgroundColor) pseudo.backgroundColor = hover.backgroundColor;
  if (hover.color) pseudo.color = hover.color;
  if (Object.keys(pseudo).length > 0) out["&:hover"] = pseudo;

  return out;
}
