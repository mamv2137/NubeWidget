import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq, schema, withSystem } from "@nube/db";
import { logger } from "@nube/observability";
import { env } from "./env";

/**
 * Dev-only mocked store. When there's no real session and we're NOT in production, the
 * dashboard falls back to this store so you can build/iterate without a live Tiendanube
 * OAuth flow. A real session cookie always takes precedence. Disable with
 * DEV_MOCK_STORE=false; production never uses it.
 */
const DEV_STORE_ID = "00000000-0000-4000-8000-000000000001";

function devMockEnabled(): boolean {
  if (process.env.DEV_MOCK_STORE === "false") return false;
  return process.env.NODE_ENV !== "production" || process.env.DEV_MOCK_STORE === "true";
}

const devLog = logger.child({ component: "session.dev" });
let devStoreIdCache: string | null = null;
let devStoreReady: Promise<void> | null = null;

function ensureSyntheticDevStore(): Promise<void> {
  if (!devStoreReady) {
    devStoreReady = withSystem((tx) =>
      tx
        .insert(schema.stores)
        .values({ id: DEV_STORE_ID, tnStoreId: "dev", name: "Dev Store", status: "active", planKey: "free", scopes: [] })
        .onConflictDoNothing({ target: schema.stores.id }),
    )
      .then(() => devLog.info("dev mock store ready", { store_id: DEV_STORE_ID }))
      .catch((err) => {
        devStoreReady = null;
        throw err;
      });
  }
  return devStoreReady;
}

/**
 * Resolves which store the dev session points at:
 *  - DEV_MOCK_TN_STORE_ID set → a real, already-provisioned store (link it with
 *    `pnpm --filter @nube/db link-store`). Lets the dashboard manage a real Tiendanube store.
 *  - otherwise → a synthetic "Dev Store" created on demand.
 */
async function resolveDevStoreId(): Promise<string> {
  if (devStoreIdCache) return devStoreIdCache;

  const tn = process.env.DEV_MOCK_TN_STORE_ID;
  if (tn) {
    const id = await withSystem((tx) =>
      tx.select({ id: schema.stores.id }).from(schema.stores).where(eq(schema.stores.tnStoreId, tn)).limit(1),
    ).then((r) => r[0]?.id ?? null);
    if (id) {
      devStoreIdCache = id;
      return id;
    }
    devLog.warn("DEV_MOCK_TN_STORE_ID set but store not provisioned; run `pnpm --filter @nube/db link-store`", { tn });
  }

  await ensureSyntheticDevStore();
  devStoreIdCache = DEV_STORE_ID;
  return DEV_STORE_ID;
}

/**
 * Minimal signed session for the embedded app: the cookie holds the internal store id
 * signed (HMAC) with the server key so it can't be tampered with. No standalone auth in
 * the MVP — the session is established by the OAuth install callback (Design D2).
 */
const COOKIE = "nw_store";

function sign(value: string): string {
  return createHmac("sha256", env.tokenEncryptionKey()).update(value).digest("base64url");
}

function pack(storeId: string): string {
  return `${storeId}.${sign(storeId)}`;
}

function unpack(raw: string): string | null {
  const dot = raw.lastIndexOf(".");
  if (dot < 0) return null;
  const value = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(value);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return value;
}

export async function setStoreSession(storeId: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, pack(storeId), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getStoreSession(): Promise<string | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  const real = raw ? unpack(raw) : null;
  if (real) return real;

  if (devMockEnabled()) {
    return resolveDevStoreId();
  }
  return null;
}

export async function clearStoreSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Server-page guard: returns the store id or redirects to the connect screen. */
export async function requireStorePage(): Promise<string> {
  const storeId = await getStoreSession();
  if (!storeId) redirect("/");
  return storeId;
}
