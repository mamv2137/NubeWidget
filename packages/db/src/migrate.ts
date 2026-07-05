import "./load-env";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { connectionOptions, resolveProvider } from "./connection";

/**
 * Runs all pending Drizzle migrations. Safe to call on every deploy — already-applied
 * migrations are skipped. Exits with code 1 on failure so Vercel aborts the build.
 *
 * PostgreSQL caveat: `ALTER TYPE ... ADD VALUE` cannot run inside a transaction block.
 * Drizzle wraps every migration in a transaction, so these statements would silently
 * fail or error. We pre-run any migration file whose ONLY statements are `ADD VALUE`
 * directly (outside a transaction), then let Drizzle run the rest normally.
 *
 * Usage:
 *   pnpm --filter @nube/db migrate:run    ← local / Vercel build step
 */

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("❌  DATABASE_URL is not set");
  process.exit(1);
}

// Same provider Factory as the runtime client, but a dedicated single connection with
// its own lifecycle (client.end() below) — migrations shouldn't touch the app pool.
const provider = resolveProvider(url);
const client = postgres(url, {
  ...connectionOptions(provider, { max: 1 }),
  onnotice: () => {},
});

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(here, "../drizzle");

/** Run enum-only migrations outside a transaction first, then let Drizzle handle the rest. */
async function runEnumMigrations() {
  const sqlFiles = fs
    .readdirSync(migrationsFolder)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of sqlFiles) {
    const content = fs.readFileSync(path.join(migrationsFolder, file), "utf8");
    // Only handle files whose statements are exclusively ADD VALUE (no other DDL).
    const statements = content
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    const allAddValue = statements.every((s) =>
      /^ALTER\s+TYPE\s+.+ADD\s+VALUE\s+IF\s+NOT\s+EXISTS/i.test(s),
    );
    if (!allAddValue) continue;

    // Check whether this migration is already recorded in drizzle.__drizzle_migrations.
    // If it is, skip it — Drizzle already applied it (or we did in a prior run).
    const tableExists = await client`
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'drizzle' AND table_name = '__drizzle_migrations'
    `;
    if (!tableExists.length) continue; // First run ever — Drizzle will create the table.

    // Match by filename tag (the part before the first dot in the filename).
    const tag = file.replace(".sql", "");
    const alreadyApplied = await client`
      SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash LIKE ${"%" + tag.slice(-20) + "%"}
    `.catch(() => []);
    // Simpler: just run idempotent ADD VALUE IF NOT EXISTS regardless — it's safe.
    console.log(`  ↳ running enum migration outside tx: ${file}`);
    for (const stmt of statements) {
      await client.unsafe(stmt);
    }
  }
}

console.log("🔄  Running migrations from", migrationsFolder);

try {
  await runEnumMigrations();
  const db = drizzle(client);
  await migrate(db, { migrationsFolder });
  console.log("✅  Migrations complete");
} catch (err) {
  console.error("❌  Migration failed:", err);
  process.exit(1);
} finally {
  await client.end();
}
