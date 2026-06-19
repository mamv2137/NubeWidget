import type { ElementStyles, StyleProps } from "@nube/contracts";
import {
  FONT_FAMILY_CSS,
  FONT_SIZE_CSS,
  FONT_WEIGHT_CSS,
  isRoleRef,
  type RoleKey,
} from "./tokens";
import type { ResolvedTheme } from "./resolve-theme";

export type ColorResolver = (value: string) => string;

/** Storefront: role → var(--nw-*). SDK: role → concrete hex from ResolvedTheme. */
export function createRoleColorResolver(theme: ResolvedTheme): ColorResolver {
  const roles: Record<RoleKey, string> = {
    accent: theme.accent,
    accentText: theme.accentText,
    text: theme.text,
    bg: theme.bg,
    surface: theme.surface,
    muted: theme.muted,
    border: theme.border,
  };
  return (value) => (isRoleRef(value) ? roles[value] : value);
}

export function createVarColorResolver(): ColorResolver {
  const varName: Record<RoleKey, string> = {
    accent: "--nw-accent",
    accentText: "--nw-accent-text",
    text: "--nw-text",
    bg: "--nw-bg",
    surface: "--nw-surface",
    muted: "--nw-muted",
    border: "--nw-border",
  };
  return (value) => (isRoleRef(value) ? `var(${varName[value]})` : value);
}

/** Merge layer-3 base StyleProps with layer-4 element override. Layer 4 wins. */
export function mergeElementStyle(
  base: StyleProps,
  override: StyleProps | undefined,
): StyleProps {
  if (!override) return base;
  return {
    ...base,
    ...override,
    hover: override.hover ?? base.hover,
  };
}

export function getElementOverride(
  elementId: string,
  overrides: ElementStyles | undefined,
): StyleProps | undefined {
  return overrides?.[elementId];
}

/** StyleProps → flat CSS record. Used by both runtimes with different color resolvers. */
export function stylePropsToCss(
  s: StyleProps,
  resolveColor: ColorResolver,
): Record<string, string> {
  const css: Record<string, string> = {};
  if (s.textAlign) css.textAlign = s.textAlign;
  if (s.fontFamily) css.fontFamily = FONT_FAMILY_CSS[s.fontFamily] ?? "inherit";
  if (s.fontSize) css.fontSize = FONT_SIZE_CSS[s.fontSize] ?? "1rem";
  if (s.fontWeight) css.fontWeight = FONT_WEIGHT_CSS[s.fontWeight] ?? "400";
  if (s.textColor) css.color = resolveColor(s.textColor);
  if (s.background) {
    css.background = s.background === "transparent" ? "transparent" : resolveColor(s.background);
    css.backgroundColor = css.background;
  }
  return css;
}

/** Layer 3 defaults + layer 4 overrides → CSS for one element. */
export function resolveElementCss(
  elementId: string,
  overrides: ElementStyles | undefined,
  base: StyleProps,
  resolveColor: ColorResolver,
): Record<string, string> {
  const merged = mergeElementStyle(base, getElementOverride(elementId, overrides));
  return stylePropsToCss(merged, resolveColor);
}

/** SDK-friendly: base style object + element overrides → Record<string, string>. */
export function resolveElementStyle(
  elementId: string,
  overrides: ElementStyles | undefined,
  base: Record<string, string>,
  theme: ResolvedTheme,
): Record<string, string> {
  const override = getElementOverride(elementId, overrides);
  if (!override) return base;
  const resolveColor = createRoleColorResolver(theme);
  const merged = { ...base };
  if (override.background) merged.backgroundColor = resolveColor(override.background);
  if (override.textColor) merged.color = resolveColor(override.textColor);
  if (override.fontWeight) merged.fontWeight = FONT_WEIGHT_CSS[override.fontWeight] ?? override.fontWeight;
  if (override.fontSize) merged.fontSize = FONT_SIZE_CSS[override.fontSize] ?? override.fontSize;
  if (override.fontFamily) merged.fontFamily = FONT_FAMILY_CSS[override.fontFamily] ?? override.fontFamily;
  if (override.textAlign) merged.textAlign = override.textAlign;
  return merged;
}
