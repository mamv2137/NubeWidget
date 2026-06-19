/**
 * @nube/blocks — the Smart Block catalog registry (pure data + Zod, zero React/DOM).
 * Consumed by the dashboard (editor), the API (validation) and, in F3, the runtime (render).
 */
export * from "./types";
export * from "./registry";
export * from "./elements";
export { bundleCrossSell, type BundleCrossSellConfig } from "./blocks/bundle-cross-sell";
export { trustBenefits, type TrustBenefitsConfig } from "./blocks/trust-benefits";
export { leadCapture, type LeadCaptureConfig } from "./blocks/lead-capture";
export { smartNudge, type SmartNudgeConfig } from "./blocks/smart-nudge";
