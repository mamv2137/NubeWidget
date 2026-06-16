import type { SdkConfigResponse } from "./types";

declare const __NUBE_BASE__: string;

/** Fetches the merchant's active checkout blocks from our config API.
 *  Runs inside the Nube SDK Web Worker — no window/document available. */
export async function fetchSdkConfig(tnStoreId: string): Promise<SdkConfigResponse | null> {
  const base = typeof __NUBE_BASE__ !== "undefined" ? __NUBE_BASE__ : "";
  const url = `${base}/runtime/v1/config?store=${encodeURIComponent(tnStoreId)}&location=checkout`;
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return r.json() as Promise<SdkConfigResponse>;
  } catch {
    return null;
  }
}
