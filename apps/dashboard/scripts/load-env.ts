import path from "node:path";
import { config } from "dotenv";

/**
 * Loads the monorepo-root env files for standalone dashboard scripts. Import this FIRST
 * (before any @nube/db import) so DATABASE_URL exists before the postgres client is built.
 * Scripts run with cwd at apps/dashboard, so the repo root is two levels up.
 */
const root = path.resolve(process.cwd(), "../..");
config({ path: path.join(root, ".env.local") });
config({ path: path.join(root, ".env") });
