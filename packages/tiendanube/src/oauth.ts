import { z } from "zod";
import { TIENDANUBE } from "./config";

/**
 * OAuth 2.0 Authorization Code flow. Tokens DO NOT expire (invalidated only on
 * reinstall/uninstall), so there is no refresh step — we just store and invalidate.
 */

export const TokenResponse = z.object({
  access_token: z.string().min(1),
  token_type: z.string(),
  /** comma-separated scopes granted to the app for this store. */
  scope: z.string(),
  /** numeric store id (kept as string). */
  user_id: z.union([z.number(), z.string()]).transform((v) => String(v)),
});
export type TokenResponse = z.infer<typeof TokenResponse>;

export interface OAuthAppConfig {
  appId: string;
  clientSecret: string;
}

export function buildAuthorizeUrl(appId: string, state: string): string {
  return TIENDANUBE.authorizeUrl(appId, state);
}

/** Exchange the authorization `code` for an access token. */
export async function exchangeCode(
  app: OAuthAppConfig,
  code: string,
  fetchImpl: typeof fetch = fetch,
): Promise<TokenResponse> {
  const res = await fetchImpl(TIENDANUBE.tokenUrl, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      client_id: app.appId,
      client_secret: app.clientSecret,
      grant_type: "authorization_code",
      code,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new TiendanubeOAuthError(`Token exchange failed (${res.status})`, res.status, text);
  }

  const json: unknown = await res.json();
  return TokenResponse.parse(json);
}

export class TiendanubeOAuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: string,
  ) {
    super(message);
    this.name = "TiendanubeOAuthError";
  }
}

export function parseScopes(scope: string): string[] {
  return scope
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
