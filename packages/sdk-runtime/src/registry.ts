import type { NubeSDK } from "@tiendanube/nube-sdk-types";
import type { SdkBlock } from "./types";
import { mountBundleCrossSell } from "./widgets/bundle-cross-sell";

export type SdkMounter = (nube: NubeSDK, block: SdkBlock) => void;

export interface SdkWidgetEntry {
  mount: SdkMounter;
}

/** Checkout widget mount registry — mirror of runtime WIDGET_REGISTRY.sdk flags. */
export const SDK_WIDGET_REGISTRY: Record<string, SdkWidgetEntry> = {
  "bundle-cross-sell": { mount: mountBundleCrossSell },
};

export function mountSdkWidget(nube: NubeSDK, block: SdkBlock): boolean {
  const entry = SDK_WIDGET_REGISTRY[block.definition_key];
  if (!entry) return false;
  entry.mount(nube, block);
  return true;
}
