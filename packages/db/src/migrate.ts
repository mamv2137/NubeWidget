import "./load-env";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Runs all pending Drizzle migrations. Safe to call on every deploy — already-applied
 * migrations are skipped. Exits with code 1 on failure so Vercel aborts the build.
 *
 * Usage:
 *   pnpm --filter @nube/db migrate:run    ← local
 *   node --import tsx/esm packages/db/src/migrate.ts  ← from monorepo root (CI/Vercel)
 */

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("❌  DATABASE_URL is not set");
  process.exit(1);
}

const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])/.test(url);
const client = postgres(url, {
  prepare: false,
  max: 1,
  ssl: isLocal ? undefined : "require",
  onnotice: () => {},
});

const db = drizzle(client);

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(here, "../drizzle");

console.log("🔄  Running migrations from", migrationsFolder);

try {
  await migrate(db, { migrationsFolder });
  console.log("✅  Migrations complete");
} catch (err) {
  console.error("❌  Migration failed:", err);
  process.exit(1);
} finally {
  await client.end();
}
