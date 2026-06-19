/** Shared token maps — single source for storefront CSS vars and SDK px values. */

export const RADIUS_PX: Record<string, number> = {
  none: 0, sm: 4, md: 8, lg: 12, xl: 16, full: 999,
};

export const RADIUS_SM_PX: Record<string, number> = {
  none: 0, sm: 2, md: 5, lg: 8, xl: 10, full: 999,
};

export const RADIUS_CSS: Record<string, string> = {
  none: "0", sm: "4px", md: "8px", lg: "12px", xl: "16px", full: "9999px",
};

export const SPACE_PX: Record<string, number> = {
  xs: 8, sm: 12, md: 16, lg: 24, xl: 32,
};

export const SPACE_SM_PX: Record<string, number> = {
  xs: 6, sm: 8, md: 12, lg: 16, xl: 20,
};

export const SPACE_CSS: Record<string, string> = {
  xs: "8px", sm: "12px", md: "16px", lg: "24px", xl: "32px",
};

export const SHADOW_CSS: Record<string, string> = {
  none: "none",
  sm: "0 1px 2px rgba(0,0,0,.08)",
  md: "0 4px 12px rgba(0,0,0,.12)",
  lg: "0 10px 30px rgba(0,0,0,.18)",
};

export const FONT_FAMILY_CSS: Record<string, string> = {
  inherit: "inherit",
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};

export const FONT_SIZE_CSS: Record<string, string> = {
  xs: "0.75rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "1.125rem",
  xl: "1.25rem",
  "2xl": "1.5rem",
};

export const FONT_WEIGHT_CSS: Record<string, string> = {
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

export const ROLE_KEYS = [
  "accent", "accentText", "text", "bg", "surface", "muted", "border",
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export function isRoleRef(value: string): value is RoleKey {
  return (ROLE_KEYS as readonly string[]).includes(value);
}
