import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme, warmTheme } from "../themes";

const configSchema = z
  .object({
    label: z.string().max(60).optional(),
    activeColor: z.string().max(30).optional(),
  })
  .strict();

export type ProductWishlistConfig = z.infer<typeof configSchema>;

export const productWishlist: BlockDefinition<ProductWishlistConfig> = {
  key: "product-wishlist",
  name: "Favoritos (Wishlist)",
  version: "1.0.0",
  description: "Botón de corazón sobre la imagen del producto. Persiste en localStorage y registra eventos para analytics.",
  configSchema,
  contentFields: [
    { kind: "text", key: "label", label: "Tooltip del botón", placeholder: "Agregar a favoritos", maxLength: 60 },
    { kind: "text", key: "activeColor", label: "Color activo (CSS)", placeholder: "#e11d48", maxLength: 30 },
  ],
  supportedPlacements: ["pdp", "global"],
  structuralVariants: [
    { value: "default", label: "Esquina superior derecha" },
    { value: "bottom-right", label: "Esquina inferior derecha" },
  ],
  editableElements: [{ id: "btn", label: "Botón corazón" }],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "red-heart",
      name: "Corazón rojo",
      structuralVariant: "default",
      theme: lightTheme,
      config: { label: "Agregar a favoritos", activeColor: "#e11d48" } satisfies ProductWishlistConfig,
    },
    {
      id: "warm-heart",
      name: "Corazón cálido",
      structuralVariant: "default",
      theme: warmTheme,
      config: { label: "Guardar en favoritos", activeColor: "#e2622d" } satisfies ProductWishlistConfig,
    },
  ],
};
