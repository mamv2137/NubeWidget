/**
 * Tiendanube/Nuvemshop integration constants. The API uses the non-standard
 * `Authentication: bearer <token>` header (NOT `Authorization`) and requires a
 * descriptive User-Agent — both common integration gotchas.
 */
export const TIENDANUBE = {
  /** Where the merchant approves the app. app_id is the public client id. */
  authorizeUrl: (appId: string, state: string) =>
    `https://www.tiendanube.com/apps/${appId}/authorize?state=${encodeURIComponent(state)}`,
  /** OAuth token exchange endpoint (POST JSON). */
  tokenUrl: "https://www.tiendanube.com/apps/authorize/token",
  /** REST API base; store id is the OAuth `user_id`. */
  apiBase: (storeId: string) => `https://api.tiendanube.com/v1/${storeId}`,
} as const;

/** Set a real contact per Tiendanube policy; overridable via env. */
export function userAgent(): string {
  const ua = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.TIENDANUBE_USER_AGENT;
  return ua ?? "NubeWidgets (support@nubewidgets.app)";
}
