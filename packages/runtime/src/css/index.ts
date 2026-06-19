import { BASE_CSS } from "./base.css";
import { BUNDLE_CROSS_SELL_CSS } from "./bundle-cross-sell.css";
import { STYLE_REEL_CSS } from "./style-reel.css";

export { BASE_CSS } from "./base.css";
export { BUNDLE_CROSS_SELL_CSS } from "./bundle-cross-sell.css";
export { STYLE_REEL_CSS } from "./style-reel.css";
export { MODAL_PORTAL_CSS, REELS_PORTAL_CSS } from "./portals.css";

/** Per-widget CSS chunks keyed by definition_key. Empty string when widget uses base only. */
const WIDGET_CSS: Record<string, string> = {
  "bundle-cross-sell": BUNDLE_CROSS_SELL_CSS,
  "style-reel": STYLE_REEL_CSS,
};

export function getWidgetCss(definitionKey: string): string {
  return WIDGET_CSS[definitionKey] ?? "";
}
