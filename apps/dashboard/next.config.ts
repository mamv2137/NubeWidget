import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import type { NextConfig } from "next";

const here = path.dirname(fileURLToPath(import.meta.url));

// Load the single monorepo-root env file (Next only auto-loads from the app dir).
const repoRoot = path.join(here, "..", "..");
loadEnv({ path: path.join(repoRoot, ".env.local") });
loadEnv({ path: path.join(repoRoot, ".env") });

const nextConfig: NextConfig = {
  // Internal packages export raw TypeScript (Turborepo "just-in-time" pattern),
  // so Next must transpile them.
  transpilePackages: [
    "@nube/blocks",
    "@nube/contracts",
    "@nube/db",
    "@nube/observability",
    "@nube/tiendanube",
    "@nube/workflow",
  ],
  // postgres.js is a server-only dependency; keep it out of any edge/client bundle.
  serverExternalPackages: ["postgres"],
  // Pin file-tracing to the monorepo root (a stray lockfile in $HOME confuses inference).
  outputFileTracingRoot: path.join(here, "../../"),
};

export default nextConfig;
