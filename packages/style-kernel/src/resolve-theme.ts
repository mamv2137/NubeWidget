import type { ThemeTokens } from "@nube/contracts";
import {
  FONT_FAMILY_CSS,
  FONT_WEIGHT_CSS,
  RADIUS_PX,
  RADIUS_SM_PX,
  SHADOW_CSS,
  SPACE_PX,
  SPACE_SM_PX,
} from "./tokens";

/** Concrete theme values for SDK runtime (no CSS vars). */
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
  bodyWeight: string;
  animation: ThemeTokens["animation"];
}

export function resolveTheme(t: ThemeTokens): ResolvedTheme {
  const c = t.colors;
  const typo = t.typography;
  return {
    bg: c.bg,
    surface: c.surface ?? c.bg,
    text: c.text,
    muted: c.muted ?? c.text,
    accent: c.accent,
    accentText: c.accentText ?? "#ffffff",
    border: c.border ?? "transparent",
    radius: RADIUS_PX[t.radius] ?? 8,
    radiusSm: RADIUS_SM_PX[t.radius] ?? 5,
    space: SPACE_PX[t.spacing] ?? 16,
    spaceSm: SPACE_SM_PX[t.spacing] ?? 12,
    shadow: SHADOW_CSS[t.shadow] ?? SHADOW_CSS.sm ?? "none",
    fontFamily: FONT_FAMILY_CSS[typo.fontFamily] ?? "inherit",
    headingWeight: FONT_WEIGHT_CSS[typo.headingWeight] ?? "700",
    bodyWeight: FONT_WEIGHT_CSS[typo.bodyWeight] ?? "400",
    animation: t.animation,
  };
}

export function px(n: number): `${number}px` {
  return `${n}px`;
}
