import { z } from "zod";
import { ThemeTokens, type PartialThemeTokens } from "./theme";

/**
 * Per-element styling for the atomic widget system. A widget is composed of atoms; each atom can be
 * individually styled via `StyleProps`, resolved through the 3-layer token cascade (widget base →
 * store theme → widget custom) plus the element override here (most specific). Colors may pin a brand
 * ROLE (so they track the cascade) or be a literal hex.
 */

const HexColor = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "must be a hex color");

/** A brand role token resolved from the widget's theme cascade (→ `--nw-<role>`). */
export const RoleRef = z.enum(["accent", "accentText", "text", "bg", "surface", "muted", "border"]);
export type RoleRef = z.infer<typeof RoleRef>;

/** A color is either a literal hex or a brand role reference. */
export const ColorValue = z.union([HexColor, RoleRef]);
export type ColorValue = z.infer<typeof ColorValue>;

const TextAlign = z.enum(["left", "center", "right"]);
const FontFamily = z.enum(["inherit", "sans", "serif", "mono"]);
const FontWeight = z.enum(["normal", "medium", "semibold", "bold"]);
/** Bounded font-size scale (mapped to rem in the runtime). */
const FontSize = z.enum(["xs", "sm", "base", "lg", "xl", "2xl"]);

/** Bounded hover overrides for interactive atoms (subset of base color surface). */
export const HoverStyleProps = z
  .object({
    textColor: ColorValue.optional(),
    background: z.union([ColorValue, z.literal("transparent")]).optional(),
  })
  .strict();
export type HoverStyleProps = z.infer<typeof HoverStyleProps>;

/** Bounded, editable visual properties for a single atom (MVP: text + color surface). */
export const StyleProps = z
  .object({
    textAlign: TextAlign.optional(),
    fontFamily: FontFamily.optional(),
    fontSize: FontSize.optional(),
    fontWeight: FontWeight.optional(),
    textColor: ColorValue.optional(),
    background: z.union([ColorValue, z.literal("transparent")]).optional(),
    hover: HoverStyleProps.optional(),
  })
  .strict();
export type StyleProps = z.infer<typeof StyleProps>;

/** Sparse per-element overrides, keyed by a widget's stable atom id. */
export const ElementStyles = z.record(z.string(), StyleProps);
export type ElementStyles = z.infer<typeof ElementStyles>;

/**
 * Resolve the widget root role tokens through the cascade. Precedence (lowest→highest):
 * widget base → store theme (brand) → widget custom (user). `custom` is the instance theme (today a
 * full ThemeTokens, so it wins for every role and `store` is inert until a sparse custom layer exists —
 * see design.md D4). The runtime turns the result into `--nw-*` variables.
 */
export function mergeThemeLayers(layers: {
  base?: PartialThemeTokens;
  store?: PartialThemeTokens;
  custom: ThemeTokens;
}): ThemeTokens {
  const { base, store, custom } = layers;
  return {
    ...custom,
    colors: { ...base?.colors, ...store?.colors, ...custom.colors },
    typography: { ...base?.typography, ...store?.typography, ...custom.typography },
    radius: custom.radius ?? store?.radius ?? base?.radius ?? "md",
    spacing: custom.spacing ?? store?.spacing ?? base?.spacing ?? "md",
    shadow: custom.shadow ?? store?.shadow ?? base?.shadow ?? "sm",
    animation: custom.animation ?? store?.animation ?? base?.animation ?? "fade",
  };
}
