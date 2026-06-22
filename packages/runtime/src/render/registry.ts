import type { RenderFn } from "./dom";
import { renderBundleCrossSell } from "./bundle-cross-sell";
import { renderTrustBenefits } from "./trust-benefits";
import { renderLeadCapture } from "./lead-capture";
import { renderSmartNudge } from "./smart-nudge";
import { renderContentModal } from "./content-modal";
import { renderStyleReel } from "./style-reel";
import { renderProductWishlist } from "./product-wishlist";
import { renderProductFaq } from "./product-faq";
import { renderContentTabs } from "./content-tabs";
import { renderImageText } from "./image-text";
import { BUNDLE_CROSS_SELL_CSS } from "../css/bundle-cross-sell.css";
import { STYLE_REEL_CSS } from "../css/style-reel.css";
import { PRODUCT_WISHLIST_CSS } from "../css/product-wishlist.css";
import { PRODUCT_FAQ_CSS } from "../css/product-faq.css";
import { CONTENT_TABS_CSS } from "../css/content-tabs.css";
import { IMAGE_TEXT_CSS } from "../css/image-text.css";

export interface WidgetRegistryEntry {
  render: RenderFn;
  /** Per-widget CSS chunk (layer 2). Empty when base utilities suffice. */
  css: string;
  /** Whether a checkout SDK mount exists for this widget. */
  sdk: boolean;
}

/** key → render + CSS. Adding a block = one entry here + block definition + [optional] SDK widget. */
export const WIDGET_REGISTRY: Record<string, WidgetRegistryEntry> = {
  "bundle-cross-sell": { render: renderBundleCrossSell, css: BUNDLE_CROSS_SELL_CSS, sdk: true },
  "trust-benefits": { render: renderTrustBenefits, css: "", sdk: false },
  "lead-capture": { render: renderLeadCapture, css: "", sdk: false },
  "smart-nudge": { render: renderSmartNudge, css: "", sdk: false },
  "content-modal": { render: renderContentModal, css: "", sdk: false },
  "style-reel": { render: renderStyleReel, css: STYLE_REEL_CSS, sdk: false },
  "product-wishlist": { render: renderProductWishlist, css: PRODUCT_WISHLIST_CSS, sdk: false },
  "product-faq": { render: renderProductFaq, css: PRODUCT_FAQ_CSS, sdk: false },
  "content-tabs": { render: renderContentTabs, css: CONTENT_TABS_CSS, sdk: false },
  "image-text": { render: renderImageText, css: IMAGE_TEXT_CSS, sdk: false },
};

/** @deprecated Use WIDGET_REGISTRY. Kept for existing imports. */
export const RENDERERS: Record<string, RenderFn> = Object.fromEntries(
  Object.entries(WIDGET_REGISTRY).map(([k, v]) => [k, v.render]),
);

export function getRenderer(key: string): RenderFn | undefined {
  return WIDGET_REGISTRY[key]?.render;
}

export function getWidgetCssForKey(key: string): string {
  return WIDGET_REGISTRY[key]?.css ?? "";
}

export type { RenderFn, BlockEmit } from "./dom";
