import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme, darkTheme } from "../themes";

const configSchema = z
  .object({
    tabs: z
      .array(
        z.object({
          label: z.string().min(1).max(40),
          content: z.string().min(1).max(2000),
        }),
      )
      .min(2)
      .max(6),
  })
  .strict();

export type ContentTabsConfig = z.infer<typeof configSchema>;

export const contentTabs: BlockDefinition<ContentTabsConfig> = {
  key: "content-tabs",
  name: "Tabs de contenido",
  version: "1.0.0",
  description: "Organiza información del producto (descripción, materiales, cuidados) en pestañas.",
  configSchema,
  contentFields: [
    {
      kind: "repeater",
      key: "tabs",
      label: "Pestañas",
      itemLabel: "Pestaña",
      min: 2,
      max: 6,
      fields: [
        { kind: "text", key: "label", label: "Título de la pestaña", maxLength: 40, required: true },
        { kind: "textarea", key: "content", label: "Contenido", maxLength: 2000 },
      ],
    },
  ],
  supportedPlacements: ["pdp"],
  structuralVariants: [
    { value: "default", label: "Pestañas arriba" },
    { value: "pills", label: "Pills redondeados" },
  ],
  editableElements: [
    { id: "tab", label: "Pestaña activa" },
    { id: "panel", label: "Panel de contenido" },
  ],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "product-info-light",
      name: "Info de producto claro",
      structuralVariant: "default",
      theme: lightTheme,
      config: {
        tabs: [
          { label: "Descripción", content: "Describí las características principales del producto aquí." },
          { label: "Materiales", content: "Detallá los materiales y composición del producto." },
          { label: "Cuidados", content: "Instrucciones de lavado y mantenimiento." },
        ],
      } satisfies ContentTabsConfig,
    },
    {
      id: "product-info-dark",
      name: "Info de producto oscuro",
      structuralVariant: "pills",
      theme: darkTheme,
      config: {
        tabs: [
          { label: "Detalles", content: "Especificaciones técnicas del producto." },
          { label: "Envío", content: "Información de envío y tiempos de entrega." },
          { label: "Garantía", content: "Condiciones de garantía y devoluciones." },
        ],
      } satisfies ContentTabsConfig,
    },
  ],
};
