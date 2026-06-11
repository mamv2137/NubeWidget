import { z } from "zod";
import type { BlockDefinition } from "../types";
import { darkTheme, lightTheme } from "../themes";

/**
 * Smart Nudge (MVP slice): an offer that stays hidden and is revealed by a client-side
 * buyer-intent trigger. v1 keeps config flat + two triggers (exit intent / scroll) + a
 * coupon offer + toast presentation. Richer DisplayRules (idle, session_views, inline,
 * contact capture) are follow-up tasks; dynamic coupon issuance is Etapa E.
 */
const configSchema = z
  .object({
    headline: z.string().min(1).max(80),
    message: z.string().max(160).optional(),
    ctaText: z.string().min(1).max(40),
    /** shown when the visitor clicks the CTA (offer = coupon). */
    couponCode: z.string().max(40).optional(),
    /** client-side reveal trigger. */
    trigger: z.enum(["exit_intent", "scroll_50", "scroll_75"]),
  })
  .strict();

export type SmartNudgeConfig = z.infer<typeof configSchema>;

export const smartNudge: BlockDefinition<SmartNudgeConfig> = {
  key: "smart-nudge",
  name: "Smart Nudge",
  version: "0.1.0",
  description: "Oferta dirigida por intención: aparece según el comportamiento del visitante (salir, scroll).",
  configSchema,
  contentFields: [
    { kind: "text", key: "headline", label: "Encabezado", placeholder: "¿Te vas? Llevate 10% OFF", maxLength: 80, required: true },
    { kind: "textarea", key: "message", label: "Mensaje", placeholder: "Usá este cupón antes de irte.", maxLength: 160 },
    { kind: "text", key: "ctaText", label: "Texto del botón", placeholder: "Mostrar mi cupón", maxLength: 40, required: true },
    { kind: "text", key: "couponCode", label: "Código de cupón", placeholder: "VOLVE10", maxLength: 40 },
    {
      kind: "select",
      key: "trigger",
      label: "Cuándo aparece",
      options: [
        { value: "exit_intent", label: "Al intentar salir (exit intent)" },
        { value: "scroll_50", label: "Al scrollear 50%" },
        { value: "scroll_75", label: "Al scrollear 75%" },
      ],
    },
  ],
  supportedPlacements: ["pdp", "cart"],
  structuralVariants: [{ value: "toast", label: "Toast (esquina)" }],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "exit-coupon-dark",
      name: "Cupón al salir",
      description: "Aparece al intentar abandonar la página, con un cupón.",
      structuralVariant: "toast",
      theme: darkTheme,
      config: {
        headline: "¿Te vas? Llevate 10% OFF",
        message: "Usá este cupón antes de irte.",
        ctaText: "Mostrar mi cupón",
        couponCode: "VOLVE10",
        trigger: "exit_intent",
      } satisfies SmartNudgeConfig,
    },
    {
      id: "scroll-coupon-light",
      name: "Cupón al scrollear",
      description: "Aparece cuando el visitante scrollea la mitad de la página.",
      structuralVariant: "toast",
      theme: lightTheme,
      config: {
        headline: "Antes de seguir…",
        message: "Tenemos un descuento para vos.",
        ctaText: "Quiero el descuento",
        couponCode: "HOLA10",
        trigger: "scroll_50",
      } satisfies SmartNudgeConfig,
    },
  ],
};
