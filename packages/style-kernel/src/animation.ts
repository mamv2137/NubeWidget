import type { ThemeTokens } from "@nube/contracts";

const ANIMATION_KEYFRAMES =
  "@keyframes nw-fade{from{opacity:0}to{opacity:1}}" +
  "@keyframes nw-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" +
  "@keyframes nw-scale{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}";

const ANIMATION_RULES: Record<string, string> = {
  none: "",
  fade: "animation:nw-fade .25s ease-out both",
  "slide-up": "animation:nw-up .28s ease-out both",
  scale: "animation:nw-scale .22s ease-out both",
};

const REDUCED_MOTION = "@media (prefers-reduced-motion:no-preference)";

/** Storefront: inject into Shadow DOM `<style>` for `.nw-root` entrance. */
export function storefrontEntranceCss(animation: string): string {
  const rule = ANIMATION_RULES[animation] ?? "";
  if (!rule) return ANIMATION_KEYFRAMES;
  return `${ANIMATION_KEYFRAMES}${REDUCED_MOTION}{.nw-root{${rule}}}`;
}

/** Storefront: modal dialog entrance when overlay opens. */
export function storefrontModalEntranceCss(animation: string): string {
  const rule = ANIMATION_RULES[animation] ?? "";
  if (!rule) return ANIMATION_KEYFRAMES;
  return `${ANIMATION_KEYFRAMES}${REDUCED_MOTION}{.nw-modal-overlay.nw-open .nw-modal{${rule}}}`;
}

/** SDK: approximate entrance via initial style on container (host may animate on mount). */
export function sdkEntranceStyle(animation: ThemeTokens["animation"]): Record<string, string> {
  switch (animation) {
    case "fade":
      return { opacity: "1", transition: "opacity 0.25s ease-out" };
    case "slide-up":
      return { opacity: "1", transform: "none", transition: "opacity 0.28s ease-out, transform 0.28s ease-out" };
    case "scale":
      return { opacity: "1", transform: "none", transition: "opacity 0.22s ease-out, transform 0.22s ease-out" };
    default:
      return {};
  }
}
