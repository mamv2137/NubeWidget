/**
 * @nube/runtime — storefront runtime. The shipped artifacts are the IIFE bundles built by
 * build.mjs (loader.js + runtime.js). This entry re-exports the side-effect-free pieces
 * (render registry + theme mapping) so other surfaces (e.g. the dashboard's future live
 * preview) can reuse them without importing the browser-bootstrapping entrypoints.
 */
export * from "./render";
export * from "./theme";
export { addToCart, removeFromCart, type CartAddResult } from "./cart";
export { createPlatformContext, type PlatformContext } from "./platform";
