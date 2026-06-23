import { z } from "zod";
import type { PlacementLocation } from "./common";
import {
  DEFAULT_CART_SLOT_ID,
  DEFAULT_PDP_SLOT_ID,
  NUBE_CART_SLOTS,
  NUBE_PDP_SLOTS,
  nubeSlotSelector,
  parseNubeSlotId,
  slotPresetId,
  type NubeSlotDefinition,
} from "./nube-slots";

/** Optional CSS selector; null/undefined = runtime picks the best default for the theme. */
export const PlacementAnchor = z
  .string()
  .trim()
  .min(1)
  .max(256)
  .regex(/^[a-zA-Z0-9\s.#\[\]='":*_\-^$/,>+~()]+$/, "Selector CSS inválido")
  .nullable()
  .optional();
export type PlacementAnchor = z.infer<typeof PlacementAnchor>;

export interface AnchorPreset {
  id: string;
  label: string;
  description: string;
  /** null = automatic fallback chain in the runtime. */
  selector: string | null;
  /** sdk = Nube SDK slot (mount inside); legacy = data-store / CSS hooks (insert after). */
  kind?: "sdk" | "legacy";
  recommended?: boolean;
}

/** Tiendanube themes suffix product id: data-store="product-info-123456". */
export const TN_PRODUCT_INFO_ANCHOR = "[data-store^='product-info']";
/** @deprecated Stored on older placements; runtime still resolves it. */
export const LEGACY_PRODUCT_INFO_ANCHOR = "[data-store='product-info']";

export function isProductInfoAnchor(anchor: string | null | undefined): boolean {
  return anchor === TN_PRODUCT_INFO_ANCHOR || anchor === LEGACY_PRODUCT_INFO_ANCHOR;
}

function slotToPreset(slot: NubeSlotDefinition, recommended = false): AnchorPreset {
  return {
    id: slotPresetId(slot.id),
    label: slot.label,
    description: slot.description,
    selector: nubeSlotSelector(slot.id),
    kind: "sdk",
    recommended: recommended || slot.recommended,
  };
}

const SDK_PDP_PRESETS: AnchorPreset[] = NUBE_PDP_SLOTS.map((s) =>
  slotToPreset(s, s.id === DEFAULT_PDP_SLOT_ID),
);

const SDK_CART_PRESETS: AnchorPreset[] = NUBE_CART_SLOTS.map((s) =>
  slotToPreset(s, s.id === DEFAULT_CART_SLOT_ID),
);

/** Slots present on every page (header/footer/main), used for site-wide `global` placements. */
const SITEWIDE_SLOT_IDS = ["after_header", "before_footer", "before_main_content"];
const DEFAULT_GLOBAL_SLOT_ID = "after_header";
const SDK_GLOBAL_PRESETS: AnchorPreset[] = NUBE_PDP_SLOTS.filter((s) =>
  SITEWIDE_SLOT_IDS.includes(s.id),
).map((s) => slotToPreset(s, s.id === DEFAULT_GLOBAL_SLOT_ID));

const LEGACY_PDP_PRESETS: AnchorPreset[] = [
  {
    id: "product-info",
    label: "Debajo de product-info (legacy)",
    description:
      "⚠️ Puede romper el layout en themes con columnas (.row): el widget queda como una columna más. Preferí un slot SDK.",
    selector: TN_PRODUCT_INFO_ANCHOR,
    kind: "legacy",
  },
  {
    id: "product-form",
    label: "Debajo del formulario de compra (legacy)",
    description: "Después de .js-product-form.",
    selector: ".js-product-form",
    kind: "legacy",
  },
  {
    id: "buy-form",
    label: "Debajo del botón comprar (legacy)",
    description: "Después del formulario con acción /comprar.",
    selector: "form[action*='/comprar']",
    kind: "legacy",
  },
  {
    id: "cart-form",
    label: "Formulario cart en PDP (legacy)",
    description: "Después de form[action*='cart'] en la PDP.",
    selector: "form[action*='cart']",
    kind: "legacy",
  },
  {
    id: "product-component",
    label: "Dentro de [data-component='product'] (legacy)",
    description: "Al final del contenedor principal del producto.",
    selector: "[data-component='product']",
    kind: "legacy",
  },
  {
    id: "main",
    label: "Al final de <main> (legacy)",
    description: "Último recurso cuando no hay slots SDK.",
    selector: "main",
    kind: "legacy",
  },
];

const LEGACY_CART_PRESETS: AnchorPreset[] = [
  {
    id: "cart",
    label: "En el carrito (legacy)",
    description: "Dentro del contenedor [data-store='cart'].",
    selector: "[data-store='cart']",
    kind: "legacy",
  },
  {
    id: "js-cart",
    label: "Contenedor .js-cart (legacy)",
    description: "Después del wrapper clásico de carrito.",
    selector: ".js-cart",
    kind: "legacy",
  },
  {
    id: "cart-form",
    label: "Formulario del carrito (legacy)",
    description: "Después del formulario con acción cart.",
    selector: "form[action*='cart']",
    kind: "legacy",
  },
  {
    id: "main",
    label: "Al final de <main> (legacy)",
    description: "Último recurso.",
    selector: "main",
    kind: "legacy",
  },
];

/** Curated mount points merchants can pick in the editor (no raw CSS required). */
export const ANCHOR_PRESETS: Record<PlacementLocation, AnchorPreset[]> = {
  pdp: [
    {
      id: "auto",
      label: "Automático",
      description: "El runtime prueba slots SDK oficiales primero (recomendado: después de la descripción).",
      selector: null,
    },
    ...SDK_PDP_PRESETS,
    ...LEGACY_PDP_PRESETS,
  ],
  cart: [
    {
      id: "auto",
      label: "Automático",
      description: "El runtime prueba slots SDK del carrito primero.",
      selector: null,
    },
    ...SDK_CART_PRESETS,
    ...LEGACY_CART_PRESETS,
  ],
  global: [
    {
      id: "auto",
      label: "Automático",
      description: "Slots presentes en todas las páginas (header/footer). Para barras/flotantes la posición la da el render mode.",
      selector: null,
    },
    ...SDK_GLOBAL_PRESETS,
    {
      id: "main",
      label: "Al final de <main> (legacy)",
      description: "Último recurso site-wide.",
      selector: "main",
      kind: "legacy",
    },
  ],
  checkout: [
    {
      id: "before_main_content",
      label: "Antes del contenido principal",
      description: "Slot de checkout del Nube SDK — disponible en todos los themes.",
      selector: null,
      kind: "sdk",
      recommended: true,
    },
    {
      id: "after_line_items",
      label: "Después de los ítems del carrito",
      description: "Slot de checkout del Nube SDK.",
      selector: null,
      kind: "sdk",
    },
  ],
};

/** Ordered fallback chain when placement anchor is null (auto). */
export const AUTO_ANCHOR_CHAINS: Record<PlacementLocation, string[]> = {
  pdp: [
    ...NUBE_PDP_SLOTS.map((s) => nubeSlotSelector(s.id)),
    TN_PRODUCT_INFO_ANCHOR,
    LEGACY_PRODUCT_INFO_ANCHOR,
    ".js-product-form",
    "form[action*='/comprar']",
    "form[action*='cart']",
    "[data-component='product']",
    "main",
  ],
  cart: [
    ...NUBE_CART_SLOTS.map((s) => nubeSlotSelector(s.id)),
    "[data-store='cart']",
    "[data-store^='cart-']",
    ".js-cart",
    "form[action*='cart']",
    "main",
  ],
  global: [
    ...SITEWIDE_SLOT_IDS.map((id) => nubeSlotSelector(id)),
    "main",
  ],
  checkout: [],
};

function findPresetByAnchor(location: PlacementLocation, anchor: string): AnchorPreset | undefined {
  const slotId = parseNubeSlotId(anchor);
  if (slotId) {
    return ANCHOR_PRESETS[location].find((p) => p.id === slotPresetId(slotId));
  }
  if (location === "pdp" && isProductInfoAnchor(anchor)) {
    return ANCHOR_PRESETS.pdp.find((p) => p.id === "product-info");
  }
  return ANCHOR_PRESETS[location].find((p) => p.selector === anchor);
}

export function anchorPresetLabel(location: PlacementLocation, anchor: string | null | undefined): string {
  if (!anchor) return "Automático";
  return findPresetByAnchor(location, anchor)?.label ?? anchor;
}

export function anchorPresetId(location: PlacementLocation, anchor: string | null | undefined): string {
  if (!anchor) return "auto";
  return findPresetByAnchor(location, anchor)?.id ?? "custom";
}

export function recommendedAnchorPresetId(location: PlacementLocation): string {
  if (location === "pdp") return slotPresetId(DEFAULT_PDP_SLOT_ID);
  if (location === "cart") return slotPresetId(DEFAULT_CART_SLOT_ID);
  if (location === "checkout") return "before_main_content";
  return "auto";
}
