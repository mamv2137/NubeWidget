import { z } from "zod";
import type { BlockDefinition } from "../types";
import { darkTheme, lightTheme } from "../themes";

const configSchema = z
  .object({
    eyebrow: z.string().max(40).optional(),
    title: z.string().min(1).max(80),
    ctaText: z.string().min(1).max(40),
    discountLabel: z.string().max(24).optional(),
    products: z
      .array(
        z.object({
          id: z.string().min(1),
          title: z.string().max(160).optional(),
          image: z.string().url().optional(),
          price: z.string().max(40).optional(),
          oldPrice: z.string().max(40).optional(),
          variants: z
            .array(z.object({ id: z.string(), label: z.string().max(60) }))
            .max(100)
            .optional(),
          inStock: z.boolean().optional(),
        }),
      )
      .min(1)
      .max(6),
  })
  .strict();

export type BundleCrossSellConfig = z.infer<typeof configSchema>;

export const bundleCrossSell: BlockDefinition<BundleCrossSellConfig> = {
  key: "bundle-cross-sell",
  name: "Bundle / Cross-sell",
  version: "2.0.0",
  description: "Ofrece productos complementarios con imagen, precio y botón de agregar por ítem.",
  configSchema,
  contentFields: [
    { kind: "text", key: "eyebrow", label: "Antetítulo", placeholder: "Combiná tu look", maxLength: 40 },
    { kind: "text", key: "title", label: "Título", placeholder: "Sumá estos complementos", maxLength: 80, required: true },
    { kind: "text", key: "ctaText", label: "Texto del botón", placeholder: "Agregar seleccionados", maxLength: 40, required: true },
    { kind: "text", key: "discountLabel", label: "Etiqueta de descuento", placeholder: "-15%", maxLength: 24 },
    { kind: "product-picker", key: "products", label: "Productos complementarios", min: 1, max: 6 },
  ],
  supportedPlacements: ["pdp", "cart", "checkout"],
  structuralVariants: [
    { value: "full", label: "Completo" },
    { value: "compact", label: "Compacto" },
  ],
  editableElements: [
    { id: "container", label: "Fondo del widget" },
    { id: "eyebrow", label: "Antetítulo" },
    { id: "title", label: "Título" },
    { id: "discount", label: "Etiqueta de descuento" },
    { id: "card", label: "Tarjeta de producto" },
    { id: "cta", label: "Botón principal" },
    { id: "add-btn", label: "Botón agregar (+)" },
  ],
  emittedEvents: ["block_viewed", "block_clicked", "assisted_add_to_cart"],
  presets: [
    {
      id: "minimal-light",
      name: "Minimal claro",
      description: "Cards generosas, alto contraste, ideal para tiendas neutras.",
      structuralVariant: "full",
      theme: lightTheme,
      config: {
        eyebrow: "Combiná tu look",
        title: "Sumá estos complementos",
        ctaText: "Agregar seleccionados",
        discountLabel: "-15%",
        products: [],
      } satisfies BundleCrossSellConfig,
    },
    {
      id: "bold-dark",
      name: "Marca oscura",
      description: "Filas compactas con acento vibrante sobre fondo oscuro.",
      structuralVariant: "compact",
      theme: darkTheme,
      config: {
        eyebrow: "Suele comprarse junto",
        title: "Completá la compra",
        ctaText: "Sumar al carrito",
        discountLabel: "Combo -20%",
        products: [],
      } satisfies BundleCrossSellConfig,
    },
  ],
};
