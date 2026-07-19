/**
 * DB connection strategy (Factory + Strategy).
 *
 * This is deliberately NOT an Adapter over the ORM: Drizzle already gives us a
 * provider-agnostic query layer, and every consumer talks to the `db` / `withStore`
 * / `withSystem` port in `client.ts`. The ONLY thing that varies between providers
 * is how the connection is opened (TLS + pooling), so we select a *connection
 * strategy* by config here. Adding a provider = adding a branch below, nothing else.
 *
 * ⚠️ Multi-tenant safety: `withStore()` / `withSystem()` set `app.store_id` /
 * `app.is_system` as transaction-local GUCs (`set_config(..., true)`), which require
 * a real SQL transaction. Every strategy MUST use a transaction-capable driver.
 * postgres.js over a TCP endpoint — including Neon's `*-pooler.neon.tech` host —
 * satisfies this. Do NOT swap in the `neon-http` driver: it cannot hold a
 * transaction and would silently break RLS tenant isolation. (If you ever deploy to
 * an edge runtime without TCP sockets, add a `neon-serverless` WebSocket Pool
 * strategy here — that one is still transactional.)
 */

export type DbProvider = "supabase" | "neon" | "local";

const LOCAL_HOST = /@(localhost|127\.0\.0\.1|\[::1\])/;

/** Pick the provider from DB_PROVIDER, otherwise infer it from the connection string. */
export function resolveProvider(connectionString: string): DbProvider {
  const explicit = process.env.DB_PROVIDER?.trim().toLowerCase();
  if (explicit === "supabase" || explicit === "neon" || explicit === "local") {
    return explicit;
  }
  if (explicit) {
    throw new Error(
      `Invalid DB_PROVIDER="${explicit}" (expected: supabase | neon | local)`,
    );
  }
  if (LOCAL_HOST.test(connectionString)) return "local";
  if (/neon\.tech/i.test(connectionString)) return "neon";
  return "supabase";
}

/**
 * postgres.js options for a provider. `prepare: false` is required behind the
 * transaction-mode poolers (Supabase pgBouncer, Neon pooler) and is harmless
 * locally. Cloud providers require TLS; local Postgres doesn't.
 */
export function connectionOptions(provider: DbProvider, opts: { max: number }) {
  const ssl = provider === "local" ? undefined : ("require" as const);
  return {
    prepare: false,
    max: opts.max,
    idle_timeout: 20,
    max_lifetime: 60 * 30,
    ssl,
  };
}
