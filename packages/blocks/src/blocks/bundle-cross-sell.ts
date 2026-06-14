import { z } from "zod";
import type { BlockDefinition } from "../types";
import { darkTheme, lightTheme } from "../themes";

const configSchema = z
  .object({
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
  version: "1.0.0",
  description: "Ofrece un combo de productos complementarios con un incentivo de descuento.",
  configSchema,
  contentFields: [
    { kind: "text", key: "title", label: "Título", placeholder: "Llevá el combo y ahorrá", maxLength: 80, required: true },
    { kind: "text", key: "ctaText", label: "Texto del botón", placeholder: "Agregar combo", maxLength: 40, required: true },
    { kind: "text", key: "discountLabel", label: "Etiqueta de descuento", placeholder: "-15%", maxLength: 24 },
    { kind: "product-picker", key: "products", label: "Productos del combo", min: 1, max: 6 },
  ],
  supportedPlacements: ["pdp", "cart"],
  structuralVariants: [
    { value: "stacked", label: "Apilado" },
    { value: "inline", label: "En línea" },
  ],
  editableElements: [
    { id: "title", label: "Título" },
    { id: "discount", label: "Etiqueta de descuento" },
    { id: "cta", label: "Botón (CTA)" },
  ],
  emittedEvents: ["block_viewed", "block_clicked", "assisted_add_to_cart"],
  presets: [
    {
      id: "minimal-light",
      name: "Minimal claro",
      description: "Limpio, alto contraste, ideal para tiendas neutras.",
      structuralVariant: "stacked",
      theme: lightTheme,
      config: {
        title: "Completá tu compra y ahorrá",
        ctaText: "Agregar combo",
        discountLabel: "-15%",
        products: [],
      } satisfies BundleCrossSellConfig,
    },
    {
      id: "bold-dark",
      name: "Marca oscura",
      description: "Acento vibrante sobre fondo oscuro.",
      structuralVariant: "inline",
      theme: darkTheme,
      config: {
        title: "Combo recomendado para vos",
        ctaText: "Sumar al carrito",
        discountLabel: "Combo -20%",
        products: [],
      } satisfies BundleCrossSellConfig,
    },
  ],
};
