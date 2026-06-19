import type { ElementStyles, ThemeTokens } from "@nube/contracts";
import type { ResolvedTheme } from "@nube/style-kernel";
import {
  px,
  resolveElementHoverStyle,
  resolveElementStyle,
  resolveTheme,
  sdkEntranceStyle,
  sdkStyleWithHover,
} from "@nube/style-kernel/sdk";

/** Re-export style kernel for SDK widgets. */
export {
  px,
  resolveTheme,
  resolveElementStyle,
  resolveElementHoverStyle,
  sdkStyleWithHover,
  sdkEntranceStyle,
  type ResolvedTheme,
};

/** Block payload from /runtime/v1/config — mirrors RenderableBlock without Zod at runtime. */
export interface SdkBlock {
  instance_id: string;
  definition_key: string;
  structural_variant: string;
  anchor?: string | null;
  theme: ThemeTokens;
  config: Record<string, unknown>;
  element_styles?: ElementStyles;
}

export interface SdkConfigResponse {
  storeId: string;
  location: string;
  blocks: SdkBlock[];
}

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

/** @deprecated Use ElementStyles from @nube/contracts */
export type SdkElementStyles = ElementStyles;
