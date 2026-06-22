import { build, context } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Builds two self-contained IIFE bundles for the storefront:
 *   - loader.js  → tiny entry registered via the Tiendanube Partners Portal script
 *   - runtime.js → the renderer, lazy-loaded by the loader only when blocks exist
 * Output goes to the dashboard's /public/rt so Next serves them in dev; in prod they'd
 * be published to RUNTIME_CDN_URL. Zero runtime deps (no React, no zod) — types only.
 *
 * Pass --watch to enable incremental rebuilds on file changes (used by `pnpm dev`).
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const outdir = path.resolve(here, "../../apps/dashboard/public/rt");
const watch = process.argv.includes("--watch");

// Absolute API base baked into the loader so it works even if Tiendanube re-hosts the
// script on its own CDN. Prefer RUNTIME_CDN_URL, else Vercel's prod domain, else "" (the
// loader then falls back to deriving the origin from its own <script src>, fine locally).
const apiBase =
  process.env.RUNTIME_CDN_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

const common = {
  bundle: true,
  format: "iife",
  target: "es2018",
  minify: !watch,
  legalComments: "none",
  logLevel: "info",
  define: { __NUBE_BASE__: JSON.stringify(apiBase) },
};

if (watch) {
  const [loaderCtx, runtimeCtx] = await Promise.all([
    context({ ...common, entryPoints: { loader: path.join(here, "src/loader.ts") }, outdir }),
    context({ ...common, entryPoints: { runtime: path.join(here, "src/runtime.ts") }, outdir }),
  ]);
  await Promise.all([loaderCtx.watch(), runtimeCtx.watch()]);
  console.log(`\n[runtime] watching for changes → ${outdir}`);
} else {
  await build({ ...common, entryPoints: { loader: path.join(here, "src/loader.ts") }, outdir });
  await build({ ...common, entryPoints: { runtime: path.join(here, "src/runtime.ts") }, outdir });
  console.log(`\nRuntime bundles written to ${outdir}`);
}
