/** Stable element ids for bundle-cross-sell — shared by storefront, SDK, and editor. */
export const BUNDLE_CROSS_SELL_ELEMENTS = {
  container: "container",
  eyebrow: "eyebrow",
  title: "title",
  discount: "discount",
  card: "card",
  cta: "cta",
  addBtn: "add-btn",
} as const;

export type BundleCrossSellElementId =
  (typeof BUNDLE_CROSS_SELL_ELEMENTS)[keyof typeof BUNDLE_CROSS_SELL_ELEMENTS];
