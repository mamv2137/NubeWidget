/**
 * Nube SDK storefront slots — official mount points in Tiendanube themes.
 * @see https://dev.nuvemshop.com.br/docs/applications/nube-sdk/slots/storefront-slots
 * @see https://docs.tiendanube.com/help/integracion-con-apps
 *
 * DOM: <div class="js-nubesdk-slot" data-nubesdk-slot="after_product_description"></div>
 * Apps render *inside* the slot (append), not as a sibling of layout columns.
 */

export interface NubeSlotDefinition {
  id: string;
  label: string;
  description: string;
  recommended?: boolean;
}

/** Slots available on the product (PDP) page. */
export const NUBE_PDP_SLOTS: NubeSlotDefinition[] = [
  // ── Image overlay slots (position: absolute inside the Swiper gallery) ──────
  {
    id: "product_detail_image_top_left",
    label: "Imagen — esquina superior izquierda",
    description: "Slot sobre la imagen del producto, esquina superior izquierda. Ideal para badges o botón de favoritos.",
  },
  {
    id: "product_detail_image_top_center",
    label: "Imagen — borde superior centro",
    description: "Slot sobre la imagen del producto, centrado en el borde superior.",
  },
  {
    id: "product_detail_image_top_right",
    label: "Imagen — esquina superior derecha",
    description: "Slot sobre la imagen del producto, esquina superior derecha. Posición más común para favoritos/wishlist.",
    recommended: true,
  },
  {
    id: "product_detail_image_center_left",
    label: "Imagen — borde izquierdo centro",
    description: "Slot sobre la imagen del producto, centrado en el borde izquierdo.",
  },
  {
    id: "product_detail_image_center_center",
    label: "Imagen — centro",
    description: "Slot sobre la imagen del producto, al centro. Útil para overlays de video o CTA.",
  },
  {
    id: "product_detail_image_center_right",
    label: "Imagen — borde derecho centro",
    description: "Slot sobre la imagen del producto, centrado en el borde derecho.",
  },
  {
    id: "product_detail_image_bottom_left",
    label: "Imagen — esquina inferior izquierda",
    description: "Slot sobre la imagen del producto, esquina inferior izquierda.",
  },
  {
    id: "product_detail_image_bottom_center",
    label: "Imagen — borde inferior centro",
    description: "Slot sobre la imagen del producto, centrado en el borde inferior. Útil para barras de acción.",
  },
  {
    id: "product_detail_image_bottom_right",
    label: "Imagen — esquina inferior derecha",
    description: "Slot sobre la imagen del producto, esquina inferior derecha.",
  },
  // ── Content slots ────────────────────────────────────────────────────────────
  {
    id: "after_product_description",
    label: "Después de la descripción",
    description:
      "Recomendado para widgets de ancho completo (cross-sell, reels, beneficios). No rompe columnas del theme.",
  },
  {
    id: "after_product_detail_add_to_cart",
    label: "Después del botón comprar",
    description: "Justo debajo del formulario agregar al carrito, dentro del flujo del detalle.",
  },
  {
    id: "before_product_detail_add_to_cart",
    label: "Antes del botón comprar",
    description: "Entre variantes/cantidad y el botón agregar al carrito.",
  },
  {
    id: "after_product_detail_price",
    label: "Después del precio",
    description: "Debajo del precio y cuotas, antes de opciones de pago o envío.",
  },
  {
    id: "before_product_detail_price",
    label: "Antes del precio",
    description: "Entre el nombre del producto y el precio.",
  },
  {
    id: "after_product_detail_name",
    label: "Después del nombre",
    description: "Debajo del título del producto.",
  },
  {
    id: "before_product_detail_name",
    label: "Antes del nombre",
    description: "Arriba del título del producto.",
  },
  {
    id: "after_product_detail_payment_options",
    label: "Después de medios de pago",
    description: "Debajo del bloque de cuotas y tarjetas.",
  },
  {
    id: "before_product_detail_payment_options",
    label: "Antes de medios de pago",
    description: "Arriba del bloque de cuotas y tarjetas.",
  },
  {
    id: "after_product_detail_shipping_options",
    label: "Después de opciones de envío",
    description: "Debajo del calculador de envío en la PDP.",
  },
  {
    id: "before_product_detail_shipping_options",
    label: "Antes de opciones de envío",
    description: "Arriba del calculador de envío.",
  },
  {
    id: "before_main_content",
    label: "Antes del contenido principal",
    description: "Al inicio del <main>, antes de galería y detalle.",
  },
  {
    id: "after_header",
    label: "Después del header",
    description: "Entre el encabezado de la tienda y el contenido de la PDP.",
  },
  {
    id: "before_footer",
    label: "Antes del footer",
    description: "Al final de la página, antes del pie.",
  },
  {
    id: "before_go_to_checkout",
    label: "Antes de ir al checkout",
    description: "Cerca del CTA de checkout cuando aparece en PDP.",
  },
  {
    id: "drawer_left",
    label: "Drawer izquierdo",
    description: "Panel lateral izquierdo del theme (si está habilitado).",
  },
  {
    id: "drawer_right",
    label: "Drawer derecho",
    description: "Panel lateral derecho del theme (si está habilitado).",
  },
];

/** Slots available on the cart page. */
export const NUBE_CART_SLOTS: NubeSlotDefinition[] = [
  {
    id: "after_cart_summary",
    label: "Después del resumen",
    description: "Debajo del subtotal y totales del carrito.",
  },
  {
    id: "before_line_items",
    label: "Antes de los ítems",
    description: "Arriba de la lista de productos en el carrito.",
  },
  {
    id: "after_go_to_checkout",
    label: "Después del botón checkout",
    description: "Debajo del botón ir al checkout.",
  },
  {
    id: "after_header",
    label: "Después del header",
    description: "Entre el encabezado y el contenido del carrito.",
  },
  {
    id: "before_footer",
    label: "Antes del footer",
    description: "Al final de la página de carrito.",
  },
  {
    id: "before_main_content",
    label: "Antes del contenido principal",
    description: "Al inicio del contenido del carrito.",
  },
];

/** Default slot when merchant picks "Automático" on PDP. */
export const DEFAULT_PDP_SLOT_ID = "after_product_description";

/** Default slot when merchant picks "Automático" on cart. */
export const DEFAULT_CART_SLOT_ID = "after_cart_summary";

export function nubeSlotSelector(slotId: string): string {
  return `[data-nubesdk-slot='${slotId}']`;
}

export function parseNubeSlotId(selector: string): string | null {
  const m = selector.match(/\[data-nubesdk-slot='([^']+)'\]/);
  return m?.[1] ?? null;
}

export function isNubeSlotSelector(selector: string): boolean {
  return parseNubeSlotId(selector) !== null;
}

export function slotPresetId(slotId: string): string {
  return `slot-${slotId}`;
}
