import { z } from "zod";
import type { BlockDefinition } from "../types";
import { darkTheme, lightTheme } from "../themes";

const configSchema = z
  .object({
    headline: z.string().min(1).max(80),
    description: z.string().max(160).optional(),
    collectEmail: z.boolean(),
    collectWhatsapp: z.boolean(),
    buttonText: z.string().min(1).max(40),
    successText: z.string().min(1).max(120),
    couponCode: z.string().max(40).optional(),
  })
  .strict()
  .refine((c) => c.collectEmail || c.collectWhatsapp, {
    message: "Debe capturar al menos email o WhatsApp",
    path: ["collectEmail"],
  });

export type LeadCaptureConfig = z.infer<typeof configSchema>;

export const leadCapture: BlockDefinition<LeadCaptureConfig> = {
  key: "lead-capture",
  name: "Lead capture / Coupon unlock",
  version: "1.0.0",
  description: "Captura email/WhatsApp a cambio de desbloquear un cupón o beneficio.",
  configSchema,
  contentFields: [
    { kind: "text", key: "headline", label: "Encabezado", placeholder: "Desbloqueá tu 10% OFF", maxLength: 80, required: true },
    { kind: "textarea", key: "description", label: "Descripción", placeholder: "Dejanos tu email y te enviamos el cupón.", maxLength: 160 },
    { kind: "switch", key: "collectEmail", label: "Pedir email" },
    { kind: "switch", key: "collectWhatsapp", label: "Pedir WhatsApp" },
    { kind: "text", key: "buttonText", label: "Texto del botón", placeholder: "Quiero mi cupón", maxLength: 40, required: true },
    { kind: "text", key: "successText", label: "Mensaje de éxito", placeholder: "¡Listo! Revisá tu correo.", maxLength: 120, required: true },
    { kind: "text", key: "couponCode", label: "Código de cupón", placeholder: "WELCOME10", maxLength: 40 },
  ],
  supportedPlacements: ["pdp", "cart"],
  structuralVariants: [
    { value: "inline", label: "En línea" },
    { value: "card", label: "Tarjeta" },
  ],
  editableElements: [
    { id: "title", label: "Título" },
    { id: "description", label: "Descripción" },
    { id: "cta", label: "Botón" },
  ],
  emittedEvents: ["block_viewed", "block_clicked", "block_submitted"],
  presets: [
    {
      id: "coupon-light",
      name: "Cupón claro",
      structuralVariant: "card",
      theme: lightTheme,
      config: {
        headline: "Desbloqueá tu 10% OFF",
        description: "Dejanos tu email y te enviamos el cupón al instante.",
        collectEmail: true,
        collectWhatsapp: false,
        buttonText: "Quiero mi cupón",
        successText: "¡Listo! Revisá tu correo.",
        couponCode: "WELCOME10",
      } satisfies LeadCaptureConfig,
    },
    {
      id: "whatsapp-dark",
      name: "WhatsApp oscuro",
      structuralVariant: "inline",
      theme: darkTheme,
      config: {
        headline: "Sumate y enterate de las ofertas",
        description: "Te avisamos por WhatsApp.",
        collectEmail: false,
        collectWhatsapp: true,
        buttonText: "Quiero enterarme",
        successText: "¡Gracias! Te escribimos pronto.",
      } satisfies LeadCaptureConfig,
    },
  ],
};
