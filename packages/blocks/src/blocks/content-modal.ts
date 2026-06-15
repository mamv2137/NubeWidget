import { z } from "zod";
import type { BlockDefinition } from "../types";
import { lightTheme, darkTheme } from "../themes";

/**
 * Content Modal: a trigger button rendered at the placement that opens an overlay with
 * varied content. Two structural variants decide what the modal shows:
 *   - "rich"  → free-form sections (subtítulo + texto), e.g. product info, care guide.
 *   - "table" → a data table (guía de talles, medidas de taller, especificaciones).
 * The config is a flat superset; variant-scoped fields (`variants`) keep the editor clean.
 */
const sectionSchema = z.object({
  heading: z.string().max(80).optional(),
  body: z.string().max(2000).optional(),
});

const rowSchema = z.object({
  c1: z.string().max(80).optional(),
  c2: z.string().max(80).optional(),
  c3: z.string().max(80).optional(),
  c4: z.string().max(80).optional(),
  c5: z.string().max(80).optional(),
});

const configSchema = z
  .object({
    /** the button rendered at the placement. */
    triggerText: z.string().min(1).max(40),
    /** heading inside the modal. */
    modalTitle: z.string().max(80).optional(),
    /** intro paragraph shown above the content in both variants. */
    intro: z.string().max(300).optional(),
    /** backdrop scrim strength (0 = transparent, 100 = solid black). */
    overlayOpacity: z.number().int().min(0).max(100).optional(),
    /** dialog entrance when the modal opens. */
    modalAnimation: z.enum(["none", "fade", "slide-up", "scale"]).optional(),
    /** "rich" variant content. */
    sections: z.array(sectionSchema).max(12).optional(),
    /** "table" variant: column headers (drive how many cells render per row). */
    columns: z.array(z.object({ label: z.string().min(1).max(40) })).max(5).optional(),
    /** "table" variant: rows; only the first N cells (N = columns.length) are shown. */
    rows: z.array(rowSchema).max(50).optional(),
  })
  .strict();

export type ContentModalConfig = z.infer<typeof configSchema>;

export const contentModal: BlockDefinition<ContentModalConfig> = {
  key: "content-modal",
  name: "Modal de contenido",
  version: "0.1.0",
  description:
    "Un botón que abre un modal con contenido: guía de talles/medidas, información del producto, y más.",
  configSchema,
  contentFields: [
    { kind: "text", key: "triggerText", label: "Texto del botón", placeholder: "Ver guía de talles", maxLength: 40, required: true },
    { kind: "text", key: "modalTitle", label: "Título del modal", placeholder: "Guía de talles", maxLength: 80 },
    { kind: "textarea", key: "intro", label: "Texto introductorio", placeholder: "Medí sobre una prenda que ya tengas.", maxLength: 300 },
    {
      kind: "range",
      key: "overlayOpacity",
      label: "Oscuridad del fondo",
      min: 0,
      max: 100,
      step: 5,
      help: "Qué tan oscuro se ve el fondo detrás del modal al abrirlo.",
    },
    {
      kind: "select",
      key: "modalAnimation",
      label: "Animación del modal",
      options: [
        { value: "none", label: "Sin animación" },
        { value: "fade", label: "Fundido" },
        { value: "slide-up", label: "Deslizar hacia arriba" },
        { value: "scale", label: "Escala" },
      ],
    },
    {
      kind: "repeater",
      key: "sections",
      label: "Secciones",
      itemLabel: "Sección",
      max: 12,
      variants: ["rich"],
      fields: [
        { kind: "text", key: "heading", label: "Subtítulo", maxLength: 80 },
        { kind: "textarea", key: "body", label: "Contenido", maxLength: 2000 },
      ],
    },
    {
      kind: "repeater",
      key: "columns",
      label: "Columnas de la tabla",
      itemLabel: "Columna",
      max: 5,
      variants: ["table"],
      fields: [{ kind: "text", key: "label", label: "Encabezado", maxLength: 40, required: true }],
    },
    {
      kind: "repeater",
      key: "rows",
      label: "Filas de la tabla",
      itemLabel: "Fila",
      max: 50,
      variants: ["table"],
      fields: [
        { kind: "text", key: "c1", label: "Columna 1", maxLength: 80 },
        { kind: "text", key: "c2", label: "Columna 2", maxLength: 80 },
        { kind: "text", key: "c3", label: "Columna 3", maxLength: 80 },
        { kind: "text", key: "c4", label: "Columna 4", maxLength: 80 },
        { kind: "text", key: "c5", label: "Columna 5", maxLength: 80 },
      ],
    },
  ],
  supportedPlacements: ["pdp", "cart"],
  structuralVariants: [
    { value: "rich", label: "Contenido (texto)" },
    { value: "table", label: "Tabla" },
  ],
  editableElements: [
    { id: "trigger", label: "Botón" },
    { id: "modalTitle", label: "Título del modal" },
  ],
  emittedEvents: ["block_viewed", "block_clicked"],
  presets: [
    {
      id: "size-guide-light",
      name: "Guía de talles",
      description: "Botón que abre una tabla de talles/medidas.",
      structuralVariant: "table",
      theme: lightTheme,
      config: {
        triggerText: "Ver guía de talles",
        modalTitle: "Guía de talles",
        intro: "Medí sobre una prenda que ya tengas y compará con la tabla.",
        overlayOpacity: 50,
        modalAnimation: "scale",
        columns: [{ label: "Talle" }, { label: "Pecho (cm)" }, { label: "Largo (cm)" }],
        rows: [
          { c1: "S", c2: "92-96", c3: "68" },
          { c1: "M", c2: "97-101", c3: "70" },
          { c1: "L", c2: "102-106", c3: "72" },
          { c1: "XL", c2: "107-112", c3: "74" },
        ],
      } satisfies ContentModalConfig,
    },
    {
      id: "product-info-dark",
      name: "Información del producto",
      description: "Botón que abre un modal con secciones de texto.",
      structuralVariant: "rich",
      theme: darkTheme,
      config: {
        triggerText: "Más información",
        modalTitle: "Sobre este producto",
        overlayOpacity: 60,
        modalAnimation: "fade",
        sections: [
          { heading: "Materiales", body: "Algodón 100% premium, prelavado." },
          { heading: "Cuidados", body: "Lavar a máquina con agua fría. No usar secadora." },
        ],
      } satisfies ContentModalConfig,
    },
  ],
};
