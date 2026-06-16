import { build } from "tsup";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Builds the Nube SDK runtime bundle — a single minified ESM file the Partners Portal
 * loads as a Web Worker app. Output goes to apps/dashboard/public/rt so Next.js serves
 * it statically on any deployment (same pattern as packages/runtime/build.mjs).
 *
 * URL in production: https://<VERCEL_DOMAIN>/rt/sdk-runtime.min.js
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const outdir = path.resolve(here, "../../apps/dashboard/public/rt");

const base =
  process.env.RUNTIME_CDN_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "");

await build({
  entry: { "sdk-runtime": "src/main.tsx" },
  outDir: outdir,
  format: ["esm"],
  target: "esnext",
  clean: false,
  minify: true,
  bundle: true,
  sourcemap: false,
  splitting: false,
  skipNodeModulesBundle: false,
  outExtension: ({ options }) => ({ js: options.minify ? ".min.js" : ".js" }),
  esbuildOptions(options) {
    options.alias = {
      "@tiendanube/nube-sdk-jsx/dist/jsx-runtime":
        "@tiendanube/nube-sdk-jsx/jsx-runtime",
    };
    options.define = {
      __NUBE_BASE__: JSON.stringify(base),
    };
  },
});

console.log(`\nSDK runtime bundle written to ${outdir}/sdk-runtime.min.js`);
