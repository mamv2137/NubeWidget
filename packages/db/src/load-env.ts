import path from "node:path";
import { config } from "dotenv";

/**
 * Loads the monorepo-root env files so DB tooling (drizzle-kit, seed) sees the same
 * single `.env.local` the rest of the project uses. db CLI commands run with cwd at
 * packages/db, so the repo root is two levels up. Import this FIRST (before ./client)
 * so DATABASE_URL exists before the postgres client is constructed.
 */
const root = path.resolve(process.cwd(), "../..");
config({ path: path.join(root, ".env.local") });
config({ path: path.join(root, ".env") });
