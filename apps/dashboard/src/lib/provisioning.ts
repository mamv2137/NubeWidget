import { randomBytes } from "node:crypto";
import { eq, schema, withSystem } from "@nube/db";
import {
  ensureRequiredWebhooks,
  encryptToken,
  exchangeCode,
  parseScopes,
  TiendanubeClient,
} from "@nube/tiendanube";
import { logger } from "@nube/observability";
import { env, oauthAppConfig, webhookCallbackUrl } from "./env";

const log = logger.child({ component: "oauth.provisioning" });

/* ------------------------------------------------------------- CSRF state -- */

export async function createOauthState(): Promise<string> {
  const state = randomBytes(24).toString("base64url");
  await withSystem((tx) => tx.insert(schema.oauthStates).values({ state }));
  return state;
}

/** Returns true if the state existed and was consumed (single-use). */
export async function consumeOauthState(state: string): Promise<boolean> {
  return withSystem(async (tx) => {
    const deleted = await tx
      .delete(schema.oauthStates)
      .where(eq(schema.oauthStates.state, state))
      .returning({ state: schema.oauthStates.state });
    return deleted.length > 0;
  });
}

/* ---------------------------------------------------------- provisioning -- */

export interface ProvisionResult {
  storeId: string;
  tnStoreId: string;
}

/**
 * Exchange the OAuth code, persist the tenant (encrypting the token), and subscribe the
 * required webhooks. Token exchange runs first so a bad code fails before any writes.
 */
export async function provisionStoreFromCode(code: string): Promise<ProvisionResult> {
  const token = await exchangeCode(oauthAppConfig(), code);
  const tnStoreId = token.user_id;
  const scopes = parseScopes(token.scope);
  const accessTokenEnc = encryptToken(token.access_token, env.tokenEncryptionKey());

  const store = await withSystem(async (tx) => {
    const rows = await tx
      .insert(schema.stores)
      .values({ tnStoreId, accessTokenEnc, scopes, status: "active", planKey: "free" })
      .onConflictDoUpdate({
        target: schema.stores.tnStoreId,
        set: { accessTokenEnc, scopes, status: "active", uninstalledAt: null },
      })
      .returning();
    const row = rows[0];
    if (!row) throw new Error("Failed to upsert store during provisioning");
    return row;
  });

  log.info("store provisioned", { store_id: store.id, tn_store_id: tnStoreId, scopes });

  // Best-effort: a webhook subscription failure must not abort a successful install.
  try {
    const client = new TiendanubeClient({ storeId: tnStoreId, accessToken: token.access_token });
    await ensureRequiredWebhooks(client, webhookCallbackUrl());
    log.info("webhooks ensured", { store_id: store.id });
  } catch (err) {
    log.warn("failed to subscribe webhooks", { store_id: store.id, err });
  }

  return { storeId: store.id, tnStoreId };
}

/** Resolve our internal store id from a Tiendanube store id; null if unknown or uninstalled. */
export async function resolveActiveStoreId(tnStoreId: string): Promise<string | null> {
  return withSystem(async (tx) => {
    const rows = await tx
      .select({ id: schema.stores.id, status: schema.stores.status })
      .from(schema.stores)
      .where(eq(schema.stores.tnStoreId, tnStoreId))
      .limit(1);
    const row = rows[0];
    return row && row.status === "active" ? row.id : null;
  });
}

/** Mark a store uninstalled and invalidate its stored token. */
export async function markStoreUninstalled(tnStoreId: string): Promise<void> {
  await withSystem((tx) =>
    tx
      .update(schema.stores)
      .set({ status: "uninstalled", accessTokenEnc: null, uninstalledAt: new Date() })
      .where(eq(schema.stores.tnStoreId, tnStoreId)),
  );
  log.info("store uninstalled", { tn_store_id: tnStoreId });
}
