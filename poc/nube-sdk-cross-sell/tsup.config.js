import { defineConfig } from "tsup";

// Mirrors the official `minimal-ui-jsx` template build: a single minified ESM bundle
// that the Partners Portal serves as the app script.
export default defineConfig({
  entry: ["src/main.tsx"],
  format: ["esm"],
  target: "esnext",
  clean: true,
  minify: true,
  bundle: true,
  sourcemap: false,
  splitting: false,
  skipNodeModulesBundle: false,
  esbuildOptions(options) {
    options.alias = {
      "@tiendanube/nube-sdk-jsx/dist/jsx-runtime": "@tiendanube/nube-sdk-jsx/jsx-runtime",
    };
  },
  outExtension: ({ options }) => ({ js: options.minify ? ".min.js" : ".js" }),
});
