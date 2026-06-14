import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme, warmTheme } from "../themes";

const BenefitIcon = z.enum(["shipping", "guarantee", "support", "secure-payment", "returns", "quality"]);

const configSchema = z
  .object({
    title: z.string().max(80).optional(),
    benefits: z
      .array(
        z.object({
          icon: BenefitIcon,
          title: z.string().min(1).max(40),
          text: z.string().max(120).optional(),
        }),
      )
      .min(1)
      .max(5),
  })
  .strict();

export type TrustBenefitsConfig = z.infer<typeof configSchema>;

const ICON_OPTIONS = [
  { value: "shipping", label: "Envío" },
  { value: "guarantee", label: "Garantía" },
  { value: "support", label: "Soporte" },
  { value: "secure-payment", label: "Pago seguro" },
  { value: "returns", label: "Devoluciones" },
  { value: "quality", label: "Calidad" },
];

export const trustBenefits: BlockDefinition<TrustBenefitsConfig> = {
  key: "trust-benefits",
  name: "Trust & Benefits",
  version: "1.0.0",
  description: "Refuerza la confianza mostrando beneficios clave (envío, garantía, soporte).",
  configSchema,
  contentFields: [
    { kind: "text", key: "title", label: "Título (opcional)", placeholder: "Por qué comprarnos", maxLength: 80 },
    {
      kind: "repeater",
      key: "benefits",
      label: "Beneficios",
      itemLabel: "Beneficio",
      min: 1,
      max: 5,
      fields: [
        { kind: "select", key: "icon", label: "Ícono", options: ICON_OPTIONS },
        { kind: "text", key: "title", label: "Título", maxLength: 40, required: true },
        { kind: "text", key: "text", label: "Detalle", maxLength: 120 },
      ],
    },
  ],
  supportedPlacements: ["pdp", "cart"],
  structuralVariants: [
    { value: "grid", label: "Grilla" },
    { value: "row", label: "Fila" },
  ],
  editableElements: [{ id: "title", label: "Título" }],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "essentials-light",
      name: "Esenciales claro",
      structuralVariant: "row",
      theme: lightTheme,
      config: {
        title: "Comprá con confianza",
        benefits: [
          { icon: "shipping", title: "Envío a todo el país", text: "Despacho en 24-48h" },
          { icon: "secure-payment", title: "Pago seguro", text: "Protegido y encriptado" },
          { icon: "returns", title: "Cambios fáciles", text: "Hasta 30 días" },
        ],
      } satisfies TrustBenefitsConfig,
    },
    {
      id: "warm-grid",
      name: "Cálido en grilla",
      structuralVariant: "grid",
      theme: warmTheme,
      config: {
        benefits: [
          { icon: "guarantee", title: "Garantía 1 año" },
          { icon: "support", title: "Soporte humano" },
          { icon: "quality", title: "Calidad premium" },
        ],
      } satisfies TrustBenefitsConfig,
    },
  ],
};
