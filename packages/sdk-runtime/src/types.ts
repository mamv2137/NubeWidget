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

export interface SdkBlock {
  instance_id: string;
  definition_key: string;
  structural_variant: string;
  /** Nube SDK slot name (e.g. "before_main_content") or CSS selector for storefront. */
  anchor?: string | null;
  theme: SdkTheme;
  config: Record<string, unknown>;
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
}

export function resolveTheme(t: SdkTheme): ResolvedTheme {
  const c = t.colors;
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
  };
}
