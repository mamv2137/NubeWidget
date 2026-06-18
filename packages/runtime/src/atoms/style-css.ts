import type { ColorValue, RoleRef, StyleProps } from "@nube/contracts";

/**
 * Maps bounded `StyleProps` to concrete CSS. Color role-references resolve to the widget's `--nw-*`
 * cascade variables (so they track store/widget theme); literal hex values pass through. Scales
 * (font size/family/weight) map to fixed values. Shared by every atom.
 */

const ROLE_VAR: Record<RoleRef, string> = {
  accent: "--nw-accent",
  accentText: "--nw-accent-text",
  text: "--nw-text",
  bg: "--nw-bg",
  surface: "--nw-surface",
  muted: "--nw-muted",
  border: "--nw-border",
};

const FONT_SIZE: Record<string, string> = {
  xs: "0.75rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "1.125rem",
  xl: "1.25rem",
  "2xl": "1.5rem",
};

const FONT_FAMILY: Record<string, string> = {
  inherit: "inherit",
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};

const FONT_WEIGHT: Record<string, string> = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

const ROLES = new Set<string>(Object.keys(ROLE_VAR));

/** Role-ref → `var(--nw-*)`; hex → literal. */
export function resolveColor(value: ColorValue): string {
  return ROLES.has(value) ? `var(${ROLE_VAR[value as RoleRef]})` : value;
}

/** Maps hover overrides to CSS custom properties consumed by widget `:hover` rules in css.ts. */
export function styleToHoverVars(s: StyleProps): Record<string, string> {
  const h = s.hover;
  if (!h) return {};
  const vars: Record<string, string> = {};
  if (h.background) vars["--nw-hover-bg"] = h.background === "transparent" ? "transparent" : resolveColor(h.background);
  if (h.textColor) vars["--nw-hover-color"] = resolveColor(h.textColor);
  if (h.background || h.textColor) vars["--nw-hover-filter"] = "none";
  return vars;
}

export function styleToCss(s: StyleProps): Record<string, string> {
  const css: Record<string, string> = {};
  if (s.textAlign) css.textAlign = s.textAlign;
  if (s.fontFamily) css.fontFamily = FONT_FAMILY[s.fontFamily] ?? "inherit";
  if (s.fontSize) css.fontSize = FONT_SIZE[s.fontSize] ?? "1rem";
  if (s.fontWeight) css.fontWeight = FONT_WEIGHT[s.fontWeight] ?? "400";
  if (s.textColor) css.color = resolveColor(s.textColor);
  if (s.background) css.background = s.background === "transparent" ? "transparent" : resolveColor(s.background);
  return { ...css, ...styleToHoverVars(s) };
}
