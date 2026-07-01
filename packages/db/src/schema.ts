import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  ActionExecutionStatus,
  ActionSpec,
  AutomationRunStatus,
  AutomationStatus,
  BlockInstanceStatus,
  PlacementLocation,
  PlacementRules,
  ElementStyles,
  PartialThemeTokens,
  PlanKey,
  PlanLimits,
  RecipeCondition,
  RecipeTrigger,
  StorefrontEventType,
  TargetingRule,
  ThemeTokens,
} from "@nube/contracts";

/**
 * Multi-tenant schema (tenant = store). Every tenant-scoped table carries `store_id`
 * and is protected by RLS (see drizzle/0000_*_rls.sql). jsonb columns are typed via
 * the shared contracts so the DB layer and the rest of the system agree on shape.
 */

/* ------------------------------------------------------------------ enums -- */
export const storeStatus = pgEnum("store_status", ["active", "suspended", "uninstalled"]);
export const planKey = pgEnum("plan_key", ["free", "starter", "growth"]);
export const blockInstanceStatus = pgEnum("block_instance_status", ["active", "inactive"]);
export const placementLocation = pgEnum("placement_location", ["pdp", "cart", "global", "checkout"]);
export const storefrontEventType = pgEnum("storefront_event_type", [
  "block_viewed",
  "block_clicked",
  "block_submitted",
  "assisted_add_to_cart",
]);
export const usageMetric = pgEnum("usage_metric", [
  "blocks",
  "automations",
  "actionable_events",
  "automation_runs",
]);
export const automationStatus = pgEnum("automation_status", ["active", "paused"]);
export const automationRunStatus = pgEnum("automation_run_status", [
  "running",
  "completed",
  "failed",
]);
export const actionExecutionStatus = pgEnum("action_execution_status", [
  "success",
  "failed",
  "skipped",
]);

/* ---------------------------------------------------------------- plans -- */
export const plans = pgTable("plans", {
  key: planKey("key").primaryKey(),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull().default(0),
  limits: jsonb("limits").$type<PlanLimits>().notNull(),
});

/* --------------------------------------------------------------- stores -- */
export const stores = pgTable(
  "stores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** Tiendanube numeric store id (their `user_id`), kept as text. */
    tnStoreId: text("tn_store_id").notNull(),
    name: text("name").notNull().default(""),
    domain: text("domain"),
    locale: text("locale").notNull().default("es"),
    currency: text("currency").notNull().default("ARS"),
    /** encrypted access token (never returned to clients). */
    accessTokenEnc: text("access_token_enc"),
    scopes: text("scopes").array().notNull().default([]),
    /** store-theme (brand) layer of the widget token cascade; null until the analyzer fills it. */
    themeTokens: jsonb("theme_tokens").$type<PartialThemeTokens>(),
    planKey: planKey("plan_key").notNull().default("free"),
    status: storeStatus("status").notNull().default("active"),
    installedAt: timestamp("installed_at", { withTimezone: true }).notNull().defaultNow(),
    uninstalledAt: timestamp("uninstalled_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("stores_tn_store_id_uq").on(t.tnStoreId)],
);

/* ------------------------------------------------------- usage_counters -- */
export const usageCounters = pgTable(
  "usage_counters",
  {
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    /** billing period "YYYY-MM". */
    period: text("period").notNull(),
    metric: usageMetric("metric").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.storeId, t.period, t.metric] })],
);

/* ---------------------------------------------------- block_definitions -- */
export const blockDefinitions = pgTable("block_definitions", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  version: text("version").notNull(),
  description: text("description"),
  configSchema: jsonb("config_schema").notNull(),
  presets: jsonb("presets").notNull(),
  supportedPlacements: placementLocation("supported_placements").array().notNull(),
  structuralVariants: text("structural_variants").array().notNull(),
  emittedEvents: storefrontEventType("emitted_events").array().notNull(),
});

/* ------------------------------------------------------ block_instances -- */
export const blockInstances = pgTable(
  "block_instances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    definitionKey: text("definition_key")
      .notNull()
      .references(() => blockDefinitions.key),
    name: text("name").notNull(),
    status: blockInstanceStatus("status").notNull().default("inactive"),
    structuralVariant: text("structural_variant").notNull(),
    theme: jsonb("theme").$type<ThemeTokens>().notNull(),
    config: jsonb("config").$type<Record<string, unknown>>().notNull(),
    /** sparse per-element style overrides (atomic widget system); null = none. */
    elementStyles: jsonb("element_styles").$type<ElementStyles>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("block_instances_store_idx").on(t.storeId)],
);

/* ----------------------------------------------------------- placements -- */
export const placements = pgTable(
  "placements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    blockInstanceId: uuid("block_instance_id")
      .notNull()
      .references(() => blockInstances.id, { onDelete: "cascade" }),
    location: placementLocation("location").notNull(),
    rules: jsonb("rules").$type<PlacementRules>().notNull(),
    /** CSS selector override; null = automatic theme defaults. */
    anchor: text("anchor"),
    /** presentation mode; `inline` defers position to the anchor/slot. */
    renderMode: text("render_mode").notNull().default("inline"),
    priority: integer("priority").notNull().default(0),
    enabled: boolean("enabled").notNull().default(true),
    /** optional client-side targeting rule; null = always render (equivalent to `{ type: "all" }`). */
    targeting: jsonb("targeting").$type<TargetingRule>(),
  },
  (t) => [index("placements_store_location_idx").on(t.storeId, t.location)],
);

/* ---------------------------------------------------------- events_raw -- */
export const eventsRaw = pgTable(
  "events_raw",
  {
    /** client-generated event id (idempotency). */
    eventId: uuid("event_id").primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    blockInstanceId: uuid("block_instance_id").notNull(),
    type: storefrontEventType("type").notNull(),
    location: placementLocation("location").notNull(),
    visitorId: text("visitor_id").notNull(),
    sessionId: text("session_id").notNull(),
    productId: text("product_id"),
    props: jsonb("props").$type<Record<string, unknown>>(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    ingestedAt: timestamp("ingested_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("events_raw_store_occurred_idx").on(t.storeId, t.occurredAt),
    index("events_raw_session_idx").on(t.storeId, t.sessionId),
  ],
);

/* -------------------------------------------------- event_rollups_daily -- */
export const eventRollupsDaily = pgTable(
  "event_rollups_daily",
  {
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    blockInstanceId: uuid("block_instance_id").notNull(),
    day: date("day").notNull(),
    eventType: storefrontEventType("event_type").notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.storeId, t.blockInstanceId, t.day, t.eventType] }),
  ],
);

/* -------------------------------------------------------------- orders -- */
/**
 * Projection of Tiendanube orders, fed by the order webhooks (+ REST detail fetch).
 * Money is stored in integer cents to keep aggregation exact. `placed_at` is the order's
 * Tiendanube `created_at`, used to bucket revenue by period.
 */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    /** Tiendanube order id (their `id`), kept as text. */
    tnOrderId: text("tn_order_id").notNull(),
    /** Human order number shown to the merchant. */
    number: text("number"),
    currency: text("currency").notNull().default("ARS"),
    totalCents: integer("total_cents").notNull().default(0),
    /** Tiendanube payment_status: paid | pending | refunded | … */
    paymentStatus: text("payment_status"),
    /** Tiendanube order status: open | closed | cancelled. */
    status: text("status"),
    placedAt: timestamp("placed_at", { withTimezone: true }).notNull(),
    raw: jsonb("raw").$type<Record<string, unknown>>(),
    ingestedAt: timestamp("ingested_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("orders_store_tn_order_uq").on(t.storeId, t.tnOrderId),
    index("orders_store_placed_idx").on(t.storeId, t.placedAt),
  ],
);

/**
 * One row per order line item. `attributed_block_instance_id` is filled at sync time when a
 * widget's `assisted_add_to_cart` for the same product preceded the order within the
 * attribution window — the basis for "assisted revenue per widget" (an estimate).
 */
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    tnProductId: text("tn_product_id"),
    tnVariantId: text("tn_variant_id"),
    quantity: integer("quantity").notNull().default(1),
    unitPriceCents: integer("unit_price_cents").notNull().default(0),
    lineTotalCents: integer("line_total_cents").notNull().default(0),
    /** widget credited with assisting this line; null = organic / unattributed. */
    attributedBlockInstanceId: uuid("attributed_block_instance_id"),
    attributedAt: timestamp("attributed_at", { withTimezone: true }),
  },
  (t) => [
    index("order_items_store_idx").on(t.storeId),
    index("order_items_order_idx").on(t.orderId),
    index("order_items_attributed_idx").on(t.storeId, t.attributedBlockInstanceId),
  ],
);

/* --------------------------------------------------------------- leads -- */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    blockInstanceId: uuid("block_instance_id").notNull(),
    email: text("email"),
    whatsapp: text("whatsapp"),
    consent: boolean("consent").notNull().default(false),
    sessionId: text("session_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("leads_store_idx").on(t.storeId)],
);

/* ------------------------------------------------------------- recipes -- */
export const recipes = pgTable("recipes", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  trigger: jsonb("trigger").$type<RecipeTrigger>().notNull(),
  conditions: jsonb("conditions").$type<RecipeCondition[]>().notNull().default([]),
  defaultActions: jsonb("default_actions").$type<ActionSpec[]>().notNull(),
});

/* --------------------------------------------------------- automations -- */
export const automations = pgTable(
  "automations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    blockInstanceId: uuid("block_instance_id").references(() => blockInstances.id, {
      onDelete: "cascade",
    }),
    recipeKey: text("recipe_key")
      .notNull()
      .references(() => recipes.key),
    actions: jsonb("actions").$type<ActionSpec[]>().notNull(),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    status: automationStatus("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("automations_store_idx").on(t.storeId)],
);

/* ------------------------------------------------------ automation_runs -- */
export const automationRuns = pgTable(
  "automation_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    automationId: uuid("automation_id")
      .notNull()
      .references(() => automations.id, { onDelete: "cascade" }),
    status: automationRunStatus("status").notNull().default("running"),
    triggerEventId: uuid("trigger_event_id"),
    context: jsonb("context").$type<Record<string, unknown>>().notNull().default({}),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    error: text("error"),
  },
  (t) => [index("automation_runs_store_started_idx").on(t.storeId, t.startedAt)],
);

/* --------------------------------------------------- action_executions -- */
export const actionExecutions = pgTable("action_executions", {
  id: uuid("id").defaultRandom().primaryKey(),
  runId: uuid("run_id")
    .notNull()
    .references(() => automationRuns.id, { onDelete: "cascade" }),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id, { onDelete: "cascade" }),
  actionType: text("action_type").notNull(),
  status: actionExecutionStatus("status").notNull(),
  request: jsonb("request").$type<Record<string, unknown>>(),
  response: jsonb("response").$type<Record<string, unknown>>(),
  executedAt: timestamp("executed_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------ webhook_events -- */
export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id"),
    tnEvent: text("tn_event").notNull(),
    /** dedupe key derived from Tiendanube payload (store + event + resource id). */
    dedupeKey: text("dedupe_key").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    hmacOk: boolean("hmac_ok").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("webhook_events_dedupe_uq").on(t.dedupeKey)],
);

/* -------------------------------------------------------- oauth_states -- */
export const oauthStates = pgTable("oauth_states", {
  state: text("state").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* --------------------------------------------------------- type helpers -- */
export type Store = typeof stores.$inferSelect;
export type NewStore = typeof stores.$inferInsert;
export type BlockInstanceRow = typeof blockInstances.$inferSelect;
export type PlacementRow = typeof placements.$inferSelect;
export type AutomationRow = typeof automations.$inferSelect;
export type AutomationRunRow = typeof automationRuns.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;

// Re-export contract aliases used by consumers selecting from typed jsonb columns.
export type {
  PlacementLocation,
  BlockInstanceStatus,
  AutomationStatus,
  AutomationRunStatus,
  ActionExecutionStatus,
  StorefrontEventType,
  PlanKey,
};
