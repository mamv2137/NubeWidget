/** Local types for the SDK runtime. Intentionally avoids importing Zod so the bundle stays clean. */

export interface SdkVariant {
  id: string;
  label: string;
}

export interface SdkProduct {
  id: string;
  title?: string;
  image?: string;
  price?: string;
  oldPrice?: string;
  variants?: SdkVariant[];
  inStock?: boolean;
}

export interface CrossSellConfig {
  eyebrow?: string;
  title?: string;
  ctaText?: string;
  discountLabel?: string;
  products?: SdkProduct[];
}

export interface SdkBlock {
  instance_id: string;
  definition_key: string;
  structural_variant: string;
  config: Record<string, unknown>;
}

export interface SdkConfigResponse {
  storeId: string;
  location: string;
  blocks: SdkBlock[];
}
