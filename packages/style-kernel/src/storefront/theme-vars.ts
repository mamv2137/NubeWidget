import type { ThemeTokens } from "@nube/contracts";
import {
  FONT_FAMILY_CSS,
  FONT_WEIGHT_CSS,
  RADIUS_CSS,
  SHADOW_CSS,
  SPACE_CSS,
} from "../tokens";

export function themeToVars(t: ThemeTokens): Record<string, string> {
  const c = t.colors;
  return {
    "--nw-bg": c.bg,
    "--nw-surface": c.surface ?? c.bg,
    "--nw-text": c.text,
    "--nw-muted": c.muted ?? c.text,
    "--nw-accent": c.accent,
    "--nw-accent-text": c.accentText ?? "#ffffff",
    "--nw-border": c.border ?? "transparent",
    "--nw-radius": RADIUS_CSS[t.radius] ?? "8px",
    "--nw-space": SPACE_CSS[t.spacing] ?? "16px",
    "--nw-shadow": SHADOW_CSS[t.shadow] ?? "none",
    "--nw-font": FONT_FAMILY_CSS[t.typography.fontFamily] ?? "inherit",
    "--nw-weight-h": FONT_WEIGHT_CSS[t.typography.headingWeight] ?? "700",
    "--nw-weight-b": FONT_WEIGHT_CSS[t.typography.bodyWeight] ?? "400",
  };
}

export function varsToCssText(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
}

/** Copies only --nw-* custom properties from an element's inline style (safe for portaled overlays). */
export function themeVarsFromElement(el: HTMLElement): Record<string, string> {
  const vars: Record<string, string> = {};
  for (let i = 0; i < el.style.length; i++) {
    const prop = el.style.item(i);
    if (prop.startsWith("--nw-")) vars[prop] = el.style.getPropertyValue(prop);
  }
  return vars;
}
