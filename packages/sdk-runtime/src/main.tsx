import type { NubeSDK } from "@tiendanube/nube-sdk-types";
import { fetchSdkConfig } from "./api";
import { mountCrossSell } from "./cross-sell";

/**
 * Entry point for the Nube SDK app. Runs inside a Web Worker on the Tiendanube checkout.
 * Fetches the merchant's configured blocks from our API and mounts each one into its slot.
 *
 * Deployment:
 *   - Script URL: https://<VERCEL_DOMAIN>/rt/sdk-runtime.min.js
 *   - Register in Partners Portal with "Use NubeSDK" flag enabled.
 *   - Works in checkout for ALL Tiendanube themes (universal).
 */
export async function App(nube: NubeSDK) {
  const tnStoreId = String(nube.getState().store.id);
  const config = await fetchSdkConfig(tnStoreId);
  if (!config?.blocks.length) return;

  for (const block of config.blocks) {
    switch (block.definition_key) {
      case "bundle-cross-sell":
        mountCrossSell(nube, block);
        break;
      // future blocks wired here
    }
  }
}
