import type { ThemeTokens } from "@nube/contracts";

/** Maps bounded ThemeTokens to CSS custom properties consumed by the block templates. */

const RADIUS: Record<string, string> = { none: "0", sm: "4px", md: "8px", lg: "12px", xl: "16px", full: "9999px" };
const SPACE: Record<string, string> = { xs: "8px", sm: "12px", md: "16px", lg: "24px", xl: "32px" };
const SHADOW: Record<string, string> = {
  none: "none",
  sm: "0 1px 2px rgba(0,0,0,.08)",
  md: "0 4px 12px rgba(0,0,0,.12)",
  lg: "0 10px 30px rgba(0,0,0,.18)",
};
const FONT: Record<string, string> = {
  inherit: "inherit",
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};
const WEIGHT: Record<string, string> = { normal: "400", medium: "500", semibold: "600", bold: "700" };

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
    "--nw-radius": RADIUS[t.radius] ?? "8px",
    "--nw-space": SPACE[t.spacing] ?? "16px",
    "--nw-shadow": SHADOW[t.shadow] ?? "none",
    "--nw-font": FONT[t.typography.fontFamily] ?? "inherit",
    "--nw-weight-h": WEIGHT[t.typography.headingWeight] ?? "700",
    "--nw-weight-b": WEIGHT[t.typography.bodyWeight] ?? "400",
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

const ANIMATION_KEYFRAMES =
  "@keyframes nw-fade{from{opacity:0}to{opacity:1}}@keyframes nw-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes nw-scale{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}";

const ANIMATION_RULES: Record<string, string> = {
  none: "",
  fade: "animation:nw-fade .25s ease-out both",
  "slide-up": "animation:nw-up .28s ease-out both",
  scale: "animation:nw-scale .22s ease-out both",
};

/** Entrance animation for block chrome (`.nw-root`). */
export function animationCss(animation: string): string {
  const rule = ANIMATION_RULES[animation] ?? "";
  return `${ANIMATION_KEYFRAMES}@media (prefers-reduced-motion:no-preference){.nw-root{${rule}}}`;
}

/** Entrance animation for the modal dialog when the overlay opens. */
export function modalAnimationCss(animation: string): string {
  const rule = ANIMATION_RULES[animation] ?? "";
  return `${ANIMATION_KEYFRAMES}@media (prefers-reduced-motion:no-preference){.nw-modal-overlay.nw-open .nw-modal{${rule}}}`;
}
