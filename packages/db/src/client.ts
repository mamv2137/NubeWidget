import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "./schema";
import { connectionOptions, resolveProvider, type DbProvider } from "./connection";

/**
 * DB client. We use postgres.js with `prepare: false` so it works behind the
 * transaction-mode pooler (pgBouncer on Supabase / Neon). The base `db` connects with
 * privileges that can bypass RLS; ALWAYS scope tenant queries either via `withStore()`
 * (sets app.store_id so RLS applies) or by filtering on store_id explicitly. Never query
 * tenant tables without one of the two.
 *
 * The connection is provider-agnostic: the driver + TLS + pooling are chosen by the
 * Factory in `connection.ts`, selected via DB_PROVIDER (or inferred from DATABASE_URL).
 * Swapping Supabase ⇄ Neon ⇄ local Postgres is a config change; nothing here or in the
 * 20+ consumers of `@nube/db` changes.
 */

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return url;
}

const connectionString = getConnectionString();
const provider: DbProvider = resolveProvider(connectionString);
const isProd = process.env.NODE_ENV === "production";

/**
 * Cache the pool on globalThis. Next.js dev (Fast Refresh / HMR) re-evaluates this module
 * on almost every edit; without a global singleton each reload opens a brand-new pool and
 * leaks the old one, quickly exhausting Postgres connection slots (error 53300). The cache
 * is keyed by connection string so changing DATABASE_URL still rebuilds the pool.
 */
const globalForDb = globalThis as unknown as {
  __nubeQueryClient__?: ReturnType<typeof postgres>;
  __nubeQueryClientKey__?: string;
};

function createQueryClient() {
  // One pool per process. Behind a transaction pooler a small pool is plenty; keep dev
  // tiny so HMR churn can't pile up connections. Per-provider TLS/pooling comes from the
  // Factory in connection.ts.
  return postgres(connectionString, connectionOptions(provider, { max: isProd ? 5 : 2 }));
}

const queryClient: ReturnType<typeof postgres> =
  globalForDb.__nubeQueryClient__ && globalForDb.__nubeQueryClientKey__ === connectionString
    ? globalForDb.__nubeQueryClient__
    : createQueryClient();

if (!isProd) {
  globalForDb.__nubeQueryClient__ = queryClient;
  globalForDb.__nubeQueryClientKey__ = connectionString;
}

export const db = drizzle(queryClient, { schema, casing: "snake_case" });
/** The active DB provider (supabase | neon | local), for logging/diagnostics. */
export const dbProvider: DbProvider = provider;
export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Run `fn` inside a transaction with `app.store_id` set, so RLS policies that read
 * current_setting('app.store_id') enforce tenant isolation for every statement.
 */
export async function withStore<T>(
  storeId: string,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.store_id', ${storeId}, true)`);
    return fn(tx);
  });
}

/**
 * Run `fn` with `app.is_system='on'`, which RLS policies treat as a cross-tenant
 * bypass. ONLY for legitimate system operations: OAuth install provisioning, resolving
 * a store from an inbound webhook, and event ingestion that must look up a store before
 * a tenant context exists. Never expose this to request handlers that act on behalf of
 * a single authenticated store — use withStore there.
 */
export async function withSystem<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.is_system', 'on', true)`);
    return fn(tx);
  });
}

export { schema };
