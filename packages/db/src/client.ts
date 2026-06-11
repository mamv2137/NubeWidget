import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * DB client. We use postgres.js with `prepare: false` so it works behind Supabase's
 * transaction-mode pooler (pgBouncer). The base `db` connects with privileges that can
 * bypass RLS; ALWAYS scope tenant queries either via `withStore()` (sets app.store_id so
 * RLS applies) or by filtering on store_id explicitly. Never query tenant tables without
 * one of the two.
 */

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return url;
}

const connectionString = getConnectionString();
const isLocalDb = /@(localhost|127\.0\.0\.1|\[::1\])/.test(connectionString);

const queryClient = postgres(connectionString, {
  prepare: false,
  // Modest pool: behind Supabase's transaction pooler each serverless instance needs few.
  max: 5,
  // Supabase (and its pooler) require TLS; local Postgres doesn't.
  ssl: isLocalDb ? undefined : "require",
});

export const db = drizzle(queryClient, { schema, casing: "snake_case" });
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
