import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme, warmTheme, darkTheme } from "../themes";

const configSchema = z
  .object({
    image: z.string().url().max(500).optional(),
    imageAlt: z.string().max(120).optional(),
    heading: z.string().max(100).optional(),
    body: z.string().max(2000).optional(),
    layout: z.enum(["image_left", "image_right"]).optional(),
    ctaLabel: z.string().max(60).optional(),
    ctaUrl: z.string().url().max(500).optional(),
  })
  .strict();

export type ImageTextConfig = z.infer<typeof configSchema>;

export const imageText: BlockDefinition<ImageTextConfig> = {
  key: "image-text",
  name: "Imagen + Texto",
  version: "1.0.0",
  description: "Bloque de dos columnas con imagen a un lado y texto al otro. Ideal para destacar características o historias de marca.",
  configSchema,
  contentFields: [
    { kind: "text", key: "image", label: "URL de la imagen", placeholder: "https://…", maxLength: 500 },
    { kind: "text", key: "imageAlt", label: "Texto alternativo (alt)", maxLength: 120 },
    { kind: "text", key: "heading", label: "Título", placeholder: "Una historia detrás del producto", maxLength: 100 },
    { kind: "textarea", key: "body", label: "Cuerpo del texto", maxLength: 2000 },
    {
      kind: "select",
      key: "layout",
      label: "Posición de la imagen",
      options: [
        { value: "image_left", label: "Imagen a la izquierda" },
        { value: "image_right", label: "Imagen a la derecha" },
      ],
    },
    { kind: "text", key: "ctaLabel", label: "Texto del botón (opcional)", placeholder: "Ver más", maxLength: 60 },
    { kind: "text", key: "ctaUrl", label: "URL del botón", placeholder: "https://…", maxLength: 500 },
  ],
  supportedPlacements: ["pdp"],
  structuralVariants: [
    { value: "default", label: "50/50" },
    { value: "wide-image", label: "Imagen ancha (60/40)" },
  ],
  editableElements: [
    { id: "heading", label: "Título" },
    { id: "body", label: "Texto" },
    { id: "cta", label: "Botón" },
  ],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "brand-story-light",
      name: "Historia de marca claro",
      structuralVariant: "default",
      theme: lightTheme,
      config: {
        heading: "Hecho con propósito",
        body: "Contá la historia detrás de tu producto. ¿Cómo nació? ¿Qué lo hace especial? Una buena historia conecta con tus clientes.",
        layout: "image_left",
        ctaLabel: "Conocé más",
        ctaUrl: "https://",
      } satisfies ImageTextConfig,
    },
    {
      id: "brand-story-warm",
      name: "Historia de marca cálido",
      structuralVariant: "wide-image",
      theme: warmTheme,
      config: {
        heading: "Artesanal y único",
        body: "Cada pieza es única. Describí el proceso de fabricación y el cuidado que ponés en cada detalle.",
        layout: "image_right",
      } satisfies ImageTextConfig,
    },
    {
      id: "product-detail-dark",
      name: "Detalle técnico oscuro",
      structuralVariant: "default",
      theme: darkTheme,
      config: {
        heading: "Tecnología de punta",
        body: "Describí las características técnicas y diferenciadores de tu producto.",
        layout: "image_left",
        ctaLabel: "Ver especificaciones",
        ctaUrl: "https://",
      } satisfies ImageTextConfig,
    },
  ],
};
