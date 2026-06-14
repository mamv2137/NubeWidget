import { z } from "zod";

/**
 * Bounded theme tokens. The editor can only emit values that pass this schema,
 * which is what protects the block's purpose (Design: bounded customization).
 * The runtime maps these to CSS custom properties.
 */

const HexColor = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "must be a hex color");

const Radius = z.enum(["none", "sm", "md", "lg", "xl", "full"]);
const Spacing = z.enum(["xs", "sm", "md", "lg", "xl"]);
const Shadow = z.enum(["none", "sm", "md", "lg"]);
const FontFamily = z.enum(["inherit", "sans", "serif", "mono"]);
const FontWeight = z.enum(["normal", "medium", "semibold", "bold"]);
const Animation = z.enum(["none", "fade", "slide-up", "scale"]);

const ThemeColors = z
  .object({
    bg: HexColor,
    surface: HexColor.optional(),
    text: HexColor,
    muted: HexColor.optional(),
    accent: HexColor,
    accentText: HexColor.optional(),
    border: HexColor.optional(),
  })
  .strict();

const ThemeTypography = z
  .object({
    fontFamily: FontFamily.default("inherit"),
    headingWeight: FontWeight.default("bold"),
    bodyWeight: FontWeight.default("normal"),
  })
  .strict();

export const ThemeTokens = z.object({
  colors: ThemeColors,
  typography: ThemeTypography,
  radius: Radius.default("md"),
  spacing: Spacing.default("md"),
  shadow: Shadow.default("sm"),
  animation: Animation.default("fade"),
});
export type ThemeTokens = z.infer<typeof ThemeTokens>;

/**
 * Deep-partial theme for the store-theme (brand) layer of the cascade — every role/token optional.
 * Filled later by the store-theme analyzer; null/empty until then.
 */
export const PartialThemeTokens = z
  .object({
    colors: ThemeColors.partial().optional(),
    typography: ThemeTypography.partial().optional(),
    radius: Radius.optional(),
    spacing: Spacing.optional(),
    shadow: Shadow.optional(),
    animation: Animation.optional(),
  })
  .partial();
export type PartialThemeTokens = z.infer<typeof PartialThemeTokens>;
