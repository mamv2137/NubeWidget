import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme } from "../themes";

const slideSchema = z.object({
  imageUrl: z
    .string()
    .max(512)
    .optional()
    .transform((v) => (v?.trim() ? v.trim() : undefined)),
  videoUrl: z
    .string()
    .max(512)
    .optional()
    .transform((v) => (v?.trim() ? v.trim() : undefined)),
  title: z.string().max(80).optional(),
  text: z.string().max(200).optional(),
});

const configSchema = z
  .object({
    title: z.string().max(80).optional(),
    hint: z.string().max(60).optional(),
    /** En mobile, al tocar una slide se abre el visor vertical tipo Reels. */
    reelsOnTap: z.boolean().optional(),
    slides: z.array(slideSchema).min(1).max(20),
  })
  .strict()
  .refine(
    (c) =>
      c.slides.every((s) => {
        if (s.imageUrl && !/^https?:\/\/.+/.test(s.imageUrl)) return false;
        if (s.videoUrl && !/^https?:\/\/.+/.test(s.videoUrl)) return false;
        return Boolean(s.imageUrl || s.videoUrl || s.title);
      }),
    { message: "Cada slide necesita título, imagen o video válido" },
  );

export type StyleReelConfig = z.infer<typeof configSchema>;

export const styleReel: BlockDefinition<StyleReelConfig> = {
  key: "style-reel",
  name: "Sección estilo Reels",
  version: "1.0.0",
  description:
    "Sección PDP con carrusel horizontal. En mobile, al tocar se abre un visor vertical con swipe infinito tipo TikTok/Reels.",
  configSchema,
  contentFields: [
    { kind: "text", key: "title", label: "Título de la sección", placeholder: "MayQueen Style", maxLength: 80 },
    {
      kind: "text",
      key: "hint",
      label: "Subtítulo / hint",
      placeholder: "Deslizá para ver más",
      maxLength: 60,
    },
    {
      kind: "switch",
      key: "reelsOnTap",
      label: "Visor Reels al tocar (mobile)",
      help: "En teléfono, un tap abre pantalla completa con swipe vertical infinito.",
    },
    {
      kind: "repeater",
      key: "slides",
      label: "Slides",
      itemLabel: "Slide",
      min: 1,
      max: 20,
      fields: [
        {
          kind: "text",
          key: "imageUrl",
          label: "URL de imagen",
          placeholder: "https://…",
          maxLength: 512,
        },
        {
          kind: "text",
          key: "videoUrl",
          label: "URL de video (opcional)",
          placeholder: "https://…/video.mp4",
          maxLength: 512,
        },
        { kind: "text", key: "title", label: "Título", maxLength: 80 },
        { kind: "textarea", key: "text", label: "Texto", maxLength: 200 },
      ],
    },
  ],
  supportedPlacements: ["pdp"],
  structuralVariants: [
    { value: "cards", label: "Tarjetas (beneficios)" },
    { value: "gallery", label: "Galería (imágenes)" },
  ],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "mayqueen-style",
      name: "Estilo MayQueen",
      description: "Tarjetas con beneficios y visor Reels en mobile.",
      structuralVariant: "cards",
      theme: lightTheme,
      config: {
        title: "MayQueen Style",
        hint: "Deslizá para ver más",
        reelsOnTap: true,
        slides: [
          {
            title: "Stock limitado",
            text: "Los talles populares se agotan primero. Asegurate el tuyo hoy.",
          },
          {
            title: "Envío rápido",
            text: "Despachamos en 24-48hs hábiles. Te enviamos el tracking al instante.",
          },
          {
            title: "10 días de garantía",
            text: "Si no te queda perfecto, hacemos cambio por talle.",
          },
        ],
      } satisfies StyleReelConfig,
    },
    {
      id: "lookbook-gallery",
      name: "Lookbook",
      description: "Carrusel de fotos estilo reel de Instagram.",
      structuralVariant: "gallery",
      theme: lightTheme,
      config: {
        title: "Ellas eligieron MayQueen",
        hint: "Deslizá para ver más",
        reelsOnTap: true,
        slides: [
          {
            imageUrl:
              "https://d2az8otjr0j19j.cloudfront.net/templates/006/725/827/twig/static/images/mq-reel/01.jpg",
            title: "En movimiento",
          },
          {
            imageUrl:
              "https://d2az8otjr0j19j.cloudfront.net/templates/006/725/827/twig/static/images/mq-reel/02.jpg",
            title: "En movimiento",
          },
          {
            imageUrl:
              "https://d2az8otjr0j19j.cloudfront.net/templates/006/725/827/twig/static/images/mq-reel/03.jpg",
            title: "En movimiento",
          },
          {
            imageUrl:
              "https://d2az8otjr0j19j.cloudfront.net/templates/006/725/827/twig/static/images/mq-reel/04.jpg",
            title: "En movimiento",
          },
        ],
      } satisfies StyleReelConfig,
    },
  ],
};
