import type { NubeSDK } from "@tiendanube/nube-sdk-types";
import { fetchSdkConfig } from "./api";
import { mountSdkWidget } from "./registry";

/**
 * Entry point for the Nube SDK app. Runs inside a Web Worker on the Tiendanube checkout.
 * Fetches the merchant's configured blocks from our API and mounts each one via SDK_WIDGET_REGISTRY.
 */
export async function App(nube: NubeSDK) {
  const tnStoreId = String(nube.getState().store.id);
  const config = await fetchSdkConfig(tnStoreId);
  if (!config?.blocks.length) return;

  for (const block of config.blocks) {
    if (!mountSdkWidget(nube, block)) {
      console.warn(`[nubewidgets] no SDK mount for "${block.definition_key}"`);
    }
  }
}
