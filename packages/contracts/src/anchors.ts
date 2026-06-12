import { z } from "zod";
import type { PlacementLocation } from "./common";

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
}

/** Tiendanube themes suffix product id: data-store="product-info-123456". */
export const TN_PRODUCT_INFO_ANCHOR = "[data-store^='product-info']";
/** @deprecated Stored on older placements; runtime still resolves it. */
export const LEGACY_PRODUCT_INFO_ANCHOR = "[data-store='product-info']";

export function isProductInfoAnchor(anchor: string | null | undefined): boolean {
  return anchor === TN_PRODUCT_INFO_ANCHOR || anchor === LEGACY_PRODUCT_INFO_ANCHOR;
}

/** Curated mount points merchants can pick in the editor (no raw CSS required). */
export const ANCHOR_PRESETS: Record<PlacementLocation, AnchorPreset[]> = {
  pdp: [
    {
      id: "auto",
      label: "Automático",
      description: "El runtime elige el mejor punto según el theme de la tienda.",
      selector: null,
    },
    {
      id: "product-info",
      label: "Debajo de la info del producto",
      description: "Justo después del bloque de título, precio y variantes.",
      selector: TN_PRODUCT_INFO_ANCHOR,
    },
    {
      id: "product-form",
      label: "Debajo del formulario de compra",
      description: "Después del selector de cantidad y botón agregar al carrito.",
      selector: ".js-product-form",
    },
    {
      id: "buy-form",
      label: "Debajo del botón comprar",
      description: "Después del formulario con acción /comprar.",
      selector: "form[action*='/comprar']",
    },
    {
      id: "cart-form",
      label: "Debajo del formulario del carrito",
      description: "Útil si el theme mezcla PDP y formulario de carrito.",
      selector: "form[action*='cart']",
    },
    {
      id: "product-component",
      label: "Dentro del componente de producto",
      description: "Al final del contenedor principal del producto.",
      selector: "[data-component='product']",
    },
    {
      id: "main",
      label: "Al final del contenido principal",
      description: "Último recurso: se agrega al final de <main>.",
      selector: "main",
    },
  ],
  cart: [
    {
      id: "auto",
      label: "Automático",
      description: "El runtime elige el mejor punto según el theme de la tienda.",
      selector: null,
    },
    {
      id: "cart",
      label: "En el carrito",
      description: "Dentro del contenedor principal del carrito.",
      selector: "[data-store='cart']",
    },
    {
      id: "js-cart",
      label: "Contenedor .js-cart",
      description: "Después del wrapper clásico de carrito en themes Tiendanube.",
      selector: ".js-cart",
    },
    {
      id: "cart-form",
      label: "Formulario del carrito",
      description: "Después del formulario con acción cart.",
      selector: "form[action*='cart']",
    },
    {
      id: "main",
      label: "Al final del contenido principal",
      description: "Último recurso: se agrega al final de <main>.",
      selector: "main",
    },
  ],
};

export function anchorPresetLabel(location: PlacementLocation, anchor: string | null | undefined): string {
  if (!anchor) return "Automático";
  if (location === "pdp" && isProductInfoAnchor(anchor)) {
    return ANCHOR_PRESETS.pdp.find((p) => p.id === "product-info")!.label;
  }
  const preset = ANCHOR_PRESETS[location].find((p) => p.selector === anchor);
  return preset?.label ?? anchor;
}

export function anchorPresetId(location: PlacementLocation, anchor: string | null | undefined): string {
  if (!anchor) return "auto";
  if (location === "pdp" && isProductInfoAnchor(anchor)) return "product-info";
  const preset = ANCHOR_PRESETS[location].find((p) => p.selector === anchor);
  return preset?.id ?? "custom";
}
