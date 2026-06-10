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

export const ThemeTokens = z.object({
  colors: z
    .object({
      bg: HexColor,
      surface: HexColor.optional(),
      text: HexColor,
      muted: HexColor.optional(),
      accent: HexColor,
      accentText: HexColor.optional(),
      border: HexColor.optional(),
    })
    .strict(),
  typography: z
    .object({
      fontFamily: FontFamily.default("inherit"),
      headingWeight: FontWeight.default("bold"),
      bodyWeight: FontWeight.default("normal"),
    })
    .strict(),
  radius: Radius.default("md"),
  spacing: Spacing.default("md"),
  shadow: Shadow.default("sm"),
  animation: Animation.default("fade"),
});
export type ThemeTokens = z.infer<typeof ThemeTokens>;
