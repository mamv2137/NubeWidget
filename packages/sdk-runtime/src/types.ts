/** Local types for the SDK runtime. No Zod imports to keep the bundle lean. */

export interface SdkThemeColors {
  bg: string;
  surface?: string;
  text: string;
  muted?: string;
  accent: string;
  accentText?: string;
  border?: string;
}

export interface SdkTheme {
  colors: SdkThemeColors;
  radius: "none" | "sm" | "md" | "lg" | "xl" | "full";
  spacing: "xs" | "sm" | "md" | "lg" | "xl";
  shadow?: "none" | "sm" | "md" | "lg";
  typography?: {
    fontFamily?: "inherit" | "sans" | "serif" | "mono";
    headingWeight?: "normal" | "medium" | "semibold" | "bold";
    bodyWeight?: "normal" | "medium" | "semibold" | "bold";
  };
}

export interface SdkVariant {
  id: string;
  label: string;
}

export interface SdkProduct {
  id: string;
  title?: string;
  image?: string;
  price?: string;
  oldPrice?: string;
  variants?: SdkVariant[];
  inStock?: boolean;
}

export interface CrossSellConfig {
  eyebrow?: string;
  title?: string;
  ctaText?: string;
  discountLabel?: string;
  products?: SdkProduct[];
}

/** Mirrors contracts/src/style.ts StyleProps — no Zod at runtime. */
export interface SdkHoverStyleProps {
  textColor?: string;
  background?: string;
}

export interface SdkStyleProps {
  textAlign?: "left" | "center" | "right";
  fontFamily?: "inherit" | "sans" | "serif" | "mono";
  fontSize?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl";
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  /** Hex color or brand role ref ("accent", "text", "bg", "surface", "muted", "border", "accentText") */
  textColor?: string;
  /** Hex color, role ref, or "transparent" */
  background?: string;
  hover?: SdkHoverStyleProps;
}

/** Sparse per-element overrides keyed by stable atom id (same ids as storefront). */
export type SdkElementStyles = Record<string, SdkStyleProps>;

export interface SdkBlock {
  instance_id: string;
  definition_key: string;
  structural_variant: string;
  /** Nube SDK slot name (e.g. "before_main_content") or CSS selector for storefront. */
  anchor?: string | null;
  theme: SdkTheme;
  config: Record<string, unknown>;
  /** Layer-4 per-element overrides — always win over the resolved theme. */
  element_styles?: SdkElementStyles;
}

export interface SdkConfigResponse {
  storeId: string;
  location: string;
  blocks: SdkBlock[];
}

// Token → px values. Must be valid SDK `Size` = `${number}px` | number | "auto".
const RADIUS: Record<string, number> = {
  none: 0, sm: 4, md: 8, lg: 12, xl: 16, full: 999,
};
// A one-step-smaller radius for inner cards.
const RADIUS_SM: Record<string, number> = {
  none: 0, sm: 2, md: 5, lg: 8, xl: 10, full: 999,
};
const SPACE: Record<string, number> = {
  xs: 8, sm: 12, md: 16, lg: 24, xl: 32,
};
const SPACE_SM: Record<string, number> = {
  xs: 6, sm: 8, md: 12, lg: 16, xl: 20,
};
const SHADOW: Record<string, string> = {
  none: "none",
  sm: "0 1px 2px rgba(0,0,0,.08)",
  md: "0 4px 12px rgba(0,0,0,.12)",
  lg: "0 10px 30px rgba(0,0,0,.18)",
};

export interface ResolvedTheme {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  border: string;
  radius: number;
  radiusSm: number;
  space: number;
  spaceSm: number;
  shadow: string;
  fontFamily: string;
  headingWeight: string;
}

const FONT_SIZE: Record<string, string> = {
  xs: "0.75rem", sm: "0.875rem", base: "1rem",
  lg: "1.125rem", xl: "1.25rem", "2xl": "1.5rem",
};
const FONT_WEIGHT: Record<string, string> = {
  normal: "400", medium: "500", semibold: "600", bold: "700",
};
const FONT_FAMILY: Record<string, string> = {
  inherit: "inherit",
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};

/** Resolves a brand role ref ("accent", "text", etc.) against the concrete theme values.
 *  In the SDK runtime there are no CSS vars — everything must be a concrete value. */
function resolveColorValue(val: string, th: ResolvedTheme): string {
  const roles: Record<string, string> = {
    accent: th.accent, accentText: th.accentText, text: th.text,
    bg: th.bg, surface: th.surface, muted: th.muted, border: th.border,
  };
  return roles[val] ?? val;
}

/**
 * Merges layer-3 (resolved theme default) with layer-4 (per-element override).
 * Layer 4 always wins. Returns a CSS-compatible style object for an SDK component's `style` prop.
 *
 * @param elementId  - stable atom id (e.g. "cta", "title", "container")
 * @param overrides  - element_styles map from the block (may be undefined)
 * @param base       - layer-3 defaults (the theme-derived style for this element)
 * @param th         - resolved theme (needed to dereference role refs in overrides)
 */
export function resolveElementStyle(
  elementId: string,
  overrides: SdkElementStyles | undefined,
  base: Record<string, string>,
  th: ResolvedTheme,
): Record<string, string> {
  const override = overrides?.[elementId];
  if (!override) return base;
  const merged = { ...base };
  if (override.background) merged.backgroundColor = resolveColorValue(override.background, th);
  if (override.textColor) merged.color = resolveColorValue(override.textColor, th);
  if (override.fontWeight) merged.fontWeight = FONT_WEIGHT[override.fontWeight] ?? override.fontWeight;
  if (override.fontSize) merged.fontSize = FONT_SIZE[override.fontSize] ?? override.fontSize;
  if (override.fontFamily) merged.fontFamily = FONT_FAMILY[override.fontFamily] ?? override.fontFamily;
  if (override.textAlign) merged.textAlign = override.textAlign;
  return merged;
}

/** Resolves layer-4 hover overrides for an element into concrete CSS values. */
export function resolveElementHoverStyle(
  elementId: string,
  overrides: SdkElementStyles | undefined,
  th: ResolvedTheme,
): Record<string, string> {
  const hover = overrides?.[elementId]?.hover;
  if (!hover) return {};
  const merged: Record<string, string> = {};
  if (hover.background) merged.backgroundColor = resolveColorValue(hover.background, th);
  if (hover.textColor) merged.color = resolveColorValue(hover.textColor, th);
  return merged;
}

/** CSS vars for hosts with matching `:hover` rules, plus nested `&:hover` for Emotion-style renderers. */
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

export function resolveTheme(t: SdkTheme): ResolvedTheme {
  const c = t.colors;
  const typo = t.typography;
  return {
    bg:         c.bg,
    surface:    c.surface    ?? c.bg,
    text:       c.text,
    muted:      c.muted      ?? c.text,
    accent:     c.accent,
    accentText: c.accentText ?? "#ffffff",
    border:     c.border     ?? "transparent",
    radius:     RADIUS[t.radius]    ?? 8,
    radiusSm:   RADIUS_SM[t.radius] ?? 5,
    space:      SPACE[t.spacing]    ?? 16,
    spaceSm:    SPACE_SM[t.spacing] ?? 12,
    shadow:     SHADOW[t.shadow ?? "sm"] ?? SHADOW.sm,
    fontFamily: FONT_FAMILY[typo?.fontFamily ?? "inherit"] ?? "inherit",
    headingWeight: FONT_WEIGHT[typo?.headingWeight ?? "bold"] ?? "700",
  };
}
