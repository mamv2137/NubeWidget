/**
 * Lazy env accessors. Read at call time (not import time) so the build doesn't fail
 * when a var is absent in a context that never uses it.
 */
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export const env = {
  appUrl: () => {
    if (process.env.APP_URL) return process.env.APP_URL;
    // On Vercel, fall back to the production domain so OAuth redirects work without
    // manually setting APP_URL after the first deploy.
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    return "http://localhost:3000";
  },
  tiendanubeAppId: () => required("TIENDANUBE_APP_ID"),
  tiendanubeClientSecret: () => required("TIENDANUBE_CLIENT_SECRET"),
  tokenEncryptionKey: () => required("TOKEN_ENCRYPTION_KEY"),
};

export function oauthAppConfig() {
  return { appId: env.tiendanubeAppId(), clientSecret: env.tiendanubeClientSecret() };
}

export function webhookCallbackUrl(): string {
  return `${env.appUrl()}/api/webhooks/tiendanube`;
}
