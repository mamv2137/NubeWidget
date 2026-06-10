import "./load-env";
import type { ActionSpec, PlanLimits, RecipeCondition, RecipeTrigger } from "@nube/contracts";
import { listDefinitions } from "@nube/blocks";
import { db } from "./client";
import { blockDefinitions, plans, recipes } from "./schema";

/**
 * Seed global, non-tenant config: subscription plans + the recipe catalog.
 * Idempotent (upsert). Block definitions are seeded by @nube/blocks in F2.
 * Run: pnpm --filter @nube/db seed   (requires DATABASE_URL).
 */

const PLAN_ROWS: { key: "free" | "starter" | "growth"; name: string; priceCents: number; limits: PlanLimits }[] =
  [
    {
      key: "free",
      name: "Free",
      priceCents: 0,
      limits: { maxBlocks: 1, maxAutomations: 1, monthlyActionableEvents: 5_000, monthlyAutomationRuns: 200 },
    },
    {
      key: "starter",
      name: "Starter",
      priceCents: 1900,
      limits: { maxBlocks: 5, maxAutomations: 5, monthlyActionableEvents: 50_000, monthlyAutomationRuns: 2_000 },
    },
    {
      key: "growth",
      name: "Growth",
      priceCents: 4900,
      limits: {
        maxBlocks: 20,
        maxAutomations: 20,
        monthlyActionableEvents: 500_000,
        monthlyAutomationRuns: 20_000,
      },
    },
  ];

type RecipeRow = {
  key: string;
  name: string;
  description: string;
  trigger: RecipeTrigger;
  conditions: RecipeCondition[];
  defaultActions: ActionSpec[];
};

const HALF_HOUR = 1_800;
const ONE_DAY = 86_400;

const RECIPE_ROWS: RecipeRow[] = [
  {
    key: "interacted-no-add",
    name: "Interactuó pero no agregó al carrito",
    description: "El visitante hizo click en el bloque pero no agregó al carrito dentro de la ventana.",
    trigger: { kind: "absence", event: "block_clicked", unless: "assisted_add_to_cart", within: HALF_HOUR },
    conditions: [],
    defaultActions: [
      { type: "email", to: "merchant", subject: "Lead tibio sin compra", body: "Un visitante interactuó con tu bloque y no compró." },
    ],
  },
  {
    key: "interacted-and-added",
    name: "Interactuó y agregó al carrito",
    description: "El bloque asistió un add-to-cart.",
    trigger: { kind: "immediate", event: "assisted_add_to_cart" },
    conditions: [],
    defaultActions: [
      { type: "webhook_out", url: "https://example.com/hook", method: "POST", payloadTemplate: { event: "assisted_add_to_cart" } },
    ],
  },
  {
    key: "left-contact",
    name: "Dejó email/WhatsApp",
    description: "El visitante envió sus datos de contacto en un bloque de captura.",
    trigger: { kind: "immediate", event: "block_submitted" },
    conditions: [],
    defaultActions: [
      { type: "email", to: "merchant", subject: "Nuevo lead capturado", body: "Tenés un nuevo contacto desde tu Smart Block." },
    ],
  },
  {
    key: "viewed-n-times-no-convert",
    name: "Vio el bloque varias veces sin convertir",
    description: "El visitante vio el bloque al menos N veces sin agregar al carrito.",
    trigger: { kind: "aggregate", event: "block_viewed", count: 3, within: ONE_DAY, unless: "assisted_add_to_cart" },
    conditions: [],
    defaultActions: [
      { type: "email", to: "merchant", subject: "Visitante recurrente sin compra", body: "Un visitante vio tu bloque varias veces sin convertir." },
    ],
  },
  {
    key: "coupon-activated",
    name: "Activó/vio cupón",
    description: "El visitante desbloqueó un cupón desde el bloque de captura.",
    trigger: { kind: "immediate", event: "block_submitted" },
    conditions: [{ path: "intent", op: "eq", value: "coupon" }],
    defaultActions: [{ type: "activate_coupon", couponCode: "WELCOME10" }],
  },
];

async function main() {
  for (const row of PLAN_ROWS) {
    await db
      .insert(plans)
      .values(row)
      .onConflictDoUpdate({ target: plans.key, set: { name: row.name, priceCents: row.priceCents, limits: row.limits } });
  }

  for (const row of RECIPE_ROWS) {
    await db
      .insert(recipes)
      .values(row)
      .onConflictDoUpdate({
        target: recipes.key,
        set: {
          name: row.name,
          description: row.description,
          trigger: row.trigger,
          conditions: row.conditions,
          defaultActions: row.defaultActions,
        },
      });
  }

  // Sync the in-code block catalog into block_definitions (FK target for instances).
  const defs = listDefinitions();
  for (const def of defs) {
    const row = {
      key: def.key,
      name: def.name,
      version: def.version,
      description: def.description,
      // The Zod schema isn't serializable; persist the editor descriptor instead.
      configSchema: { contentFields: def.contentFields },
      presets: def.presets,
      supportedPlacements: def.supportedPlacements,
      structuralVariants: def.structuralVariants.map((v) => v.value),
      emittedEvents: def.emittedEvents,
    };
    await db
      .insert(blockDefinitions)
      .values(row)
      .onConflictDoUpdate({ target: blockDefinitions.key, set: row });
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded ${PLAN_ROWS.length} plans, ${RECIPE_ROWS.length} recipes, ${defs.length} block definitions.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  });
