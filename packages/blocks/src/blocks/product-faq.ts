import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme, darkTheme } from "../themes";

const configSchema = z
  .object({
    title: z.string().max(80).optional(),
    items: z
      .array(
        z.object({
          question: z.string().min(1).max(200),
          answer: z.string().min(1).max(1000),
        }),
      )
      .min(1)
      .max(20),
  })
  .strict();

export type ProductFaqConfig = z.infer<typeof configSchema>;

export const productFaq: BlockDefinition<ProductFaqConfig> = {
  key: "product-faq",
  name: "FAQ Accordion",
  version: "1.0.0",
  description: "Preguntas frecuentes en formato acordeón para la página de producto.",
  configSchema,
  contentFields: [
    { kind: "text", key: "title", label: "Título de la sección", placeholder: "Preguntas frecuentes", maxLength: 80 },
    {
      kind: "repeater",
      key: "items",
      label: "Preguntas",
      itemLabel: "Pregunta",
      min: 1,
      max: 20,
      fields: [
        { kind: "text", key: "question", label: "Pregunta", maxLength: 200, required: true },
        { kind: "textarea", key: "answer", label: "Respuesta", maxLength: 1000 },
      ],
    },
  ],
  supportedPlacements: ["pdp"],
  structuralVariants: [
    { value: "default", label: "Estándar" },
    { value: "bordered", label: "Con borde" },
  ],
  editableElements: [
    { id: "title", label: "Título" },
    { id: "item", label: "Pregunta/respuesta" },
  ],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "light-faq",
      name: "FAQ claro",
      structuralVariant: "default",
      theme: lightTheme,
      config: {
        title: "Preguntas frecuentes",
        items: [
          { question: "¿Cuánto tarda el envío?", answer: "Los pedidos se despachan en 24-48 hs hábiles." },
          { question: "¿Hacen cambios y devoluciones?", answer: "Sí, tenés 30 días para gestionar un cambio." },
          { question: "¿Cuáles son los medios de pago?", answer: "Aceptamos todas las tarjetas y Mercado Pago." },
        ],
      } satisfies ProductFaqConfig,
    },
    {
      id: "dark-faq",
      name: "FAQ oscuro",
      structuralVariant: "bordered",
      theme: darkTheme,
      config: {
        title: "¿Tenés dudas?",
        items: [
          { question: "¿El producto tiene garantía?", answer: "Todos nuestros productos tienen 12 meses de garantía." },
          { question: "¿Puedo rastrear mi pedido?", answer: "Sí, recibirás un código de seguimiento por email." },
        ],
      } satisfies ProductFaqConfig,
    },
  ],
};
