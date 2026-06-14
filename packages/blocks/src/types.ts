import type { z } from "zod";
import type {
  BlockKey,
  PlacementLocation,
  StorefrontEventType,
  ThemeTokens,
} from "@nube/contracts";

/**
 * A block definition is the single source of truth for a Smart Block. It powers THREE
 * surfaces from one place (Design D1, "registry-driven"):
 *   - dashboard editor  → renders the Contenido tab generically from `contentFields`
 *   - server validation → `configSchema` validates instance config at the API boundary
 *   - storefront runtime → render template keyed by `key` (in @nube/runtime, F3)
 * Adding a block = add one file here. No scattered conditionals anywhere.
 */

/**
 * Editor control descriptors. The dashboard maps each `kind` to a shadcn control.
 * `variants` (optional) scopes a top-level field to specific structural variants — the
 * editor only shows it when the instance's current variant matches. Generic: lets one
 * definition expose variant-specific fields without any block-specific editor code.
 */
export type ContentField =
  | { kind: "text"; key: string; label: string; placeholder?: string; maxLength?: number; required?: boolean; variants?: string[] }
  | { kind: "textarea"; key: string; label: string; maxLength?: number; placeholder?: string; variants?: string[] }
  | { kind: "switch"; key: string; label: string; help?: string; variants?: string[] }
  | { kind: "product-picker"; key: string; label: string; min?: number; max?: number; variants?: string[] }
  | { kind: "select"; key: string; label: string; options: { value: string; label: string }[]; variants?: string[] }
  | { kind: "range"; key: string; label: string; min?: number; max?: number; step?: number; help?: string; variants?: string[] }
  | {
      kind: "repeater";
      key: string;
      label: string;
      itemLabel: string;
      min?: number;
      max?: number;
      fields: ContentField[];
      variants?: string[];
    };

export interface StructuralVariant {
  value: string;
  label: string;
}

/** An atom a merchant can style per-element; `id` matches the renderer's `data-nw-atom`. */
export interface EditableElement {
  id: string;
  label: string;
}

/** A ready-to-use starting point. Picking a preset yields a complete, valid instance. */
export interface Preset {
  id: string;
  name: string;
  description?: string;
  structuralVariant: string;
  theme: ThemeTokens;
  config: Record<string, unknown>;
}

export interface BlockDefinition<TConfig extends Record<string, unknown> = Record<string, unknown>> {
  key: BlockKey;
  name: string;
  version: string;
  description: string;
  /** validates an instance's `config` server-side. */
  configSchema: z.ZodType<TConfig>;
  /** drives the editor's Contenido tab (generic rendering). */
  contentFields: ContentField[];
  supportedPlacements: PlacementLocation[];
  structuralVariants: StructuralVariant[];
  emittedEvents: StorefrontEventType[];
  presets: Preset[];
  /** atoms the merchant can style per-element (element inspector). */
  editableElements?: EditableElement[];
}

/** Serializable catalog entry sent to the dashboard (no Zod schema — not serializable). */
export interface CatalogEntry {
  key: string;
  name: string;
  version: string;
  description: string;
  contentFields: ContentField[];
  supportedPlacements: PlacementLocation[];
  structuralVariants: StructuralVariant[];
  emittedEvents: StorefrontEventType[];
  presets: Preset[];
  editableElements?: EditableElement[];
}
