/**
 * @nube/contracts — the single shared contract surface.
 *
 * The dashboard, storefront runtime and workflow engine import ONLY from here for
 * any cross-surface payload. Types are inferred from Zod schemas (z.infer) so there
 * is exactly one source of truth, validated at every boundary.
 */
export * from "./common";
export * from "./anchors";
export * from "./nube-slots";
export * from "./theme";
export * from "./style";
export * from "./events";
export * from "./blocks";
export * from "./targeting";
export * from "./runtime";
export * from "./actions";
export * from "./recipes";
export * from "./domain-events";
export * from "./plans";
export * from "./api";
