import type { z } from "zod";
import type { ThemeTokens } from "@nube/contracts";
import type { BlockDefinition, CatalogEntry, Preset } from "./types";
import { bundleCrossSell } from "./blocks/bundle-cross-sell";
import { trustBenefits } from "./blocks/trust-benefits";
import { leadCapture } from "./blocks/lead-capture";
import { smartNudge } from "./blocks/smart-nudge";
import { contentModal } from "./blocks/content-modal";
import { styleReel } from "./blocks/style-reel";
import { productWishlist } from "./blocks/product-wishlist";
import { productFaq } from "./blocks/product-faq";
import { contentTabs } from "./blocks/content-tabs";
import { imageText } from "./blocks/image-text";

/** The registry. Adding a block = add it to this array. Nothing else changes. */
const ALL: BlockDefinition[] = [
  bundleCrossSell,
  trustBenefits,
  leadCapture,
  smartNudge,
  contentModal,
  styleReel,
  productWishlist,
  productFaq,
  contentTabs,
  imageText,
];

const BY_KEY: Record<string, BlockDefinition> = Object.fromEntries(ALL.map((d) => [d.key, d]));

export function listDefinitions(): BlockDefinition[] {
  return ALL;
}

export function getDefinition(key: string): BlockDefinition | undefined {
  return BY_KEY[key];
}

export function getPreset(key: string, presetId: string): Preset | undefined {
  return getDefinition(key)?.presets.find((p) => p.id === presetId);
}

export interface ResolvedPreset {
  theme: ThemeTokens;
  structuralVariant: string;
  config: Record<string, unknown>;
}

/**
 * Resolve a preset into a starting instance config. Note: some presets are intentionally
 * incomplete (e.g. bundle-cross-sell has no products yet) — instances start as drafts and
 * full validity is enforced on activation (see validateBlockConfig).
 */
export function resolvePreset(key: string, presetId: string): ResolvedPreset | null {
  const preset = getPreset(key, presetId);
  if (!preset) return null;
  return { theme: preset.theme, structuralVariant: preset.structuralVariant, config: preset.config };
}

export type ConfigValidation =
  | { success: true; data: Record<string, unknown> }
  | { success: false; error: z.ZodError };

/** Validate an instance config against its definition's schema (server-side boundary). */
export function validateBlockConfig(key: string, config: unknown): ConfigValidation {
  const def = getDefinition(key);
  if (!def) {
    throw new Error(`Unknown block definition: ${key}`);
  }
  const result = def.configSchema.safeParse(config);
  if (result.success) return { success: true, data: result.data };
  return { success: false, error: result.error };
}

/** Whether a structural variant is allowed for a definition. */
export function isVariantAllowed(key: string, variant: string): boolean {
  return getDefinition(key)?.structuralVariants.some((v) => v.value === variant) ?? false;
}

function toCatalogEntry(def: BlockDefinition): CatalogEntry {
  return {
    key: def.key,
    name: def.name,
    version: def.version,
    description: def.description,
    contentFields: def.contentFields,
    supportedPlacements: def.supportedPlacements,
    structuralVariants: def.structuralVariants,
    emittedEvents: def.emittedEvents,
    presets: def.presets,
    editableElements: def.editableElements,
  };
}

/** Serializable catalog for the dashboard (`/api/catalog`). Omits the Zod schema. */
export function listCatalog(): CatalogEntry[] {
  return ALL.map(toCatalogEntry);
}

export function getCatalogEntry(key: string): CatalogEntry | undefined {
  const def = getDefinition(key);
  return def ? toCatalogEntry(def) : undefined;
}
