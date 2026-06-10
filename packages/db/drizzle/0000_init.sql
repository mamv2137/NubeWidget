CREATE TYPE "public"."action_execution_status" AS ENUM('success', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."automation_run_status" AS ENUM('running', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."automation_status" AS ENUM('active', 'paused');--> statement-breakpoint
CREATE TYPE "public"."block_instance_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."placement_location" AS ENUM('pdp', 'cart');--> statement-breakpoint
CREATE TYPE "public"."plan_key" AS ENUM('free', 'starter', 'growth');--> statement-breakpoint
CREATE TYPE "public"."store_status" AS ENUM('active', 'suspended', 'uninstalled');--> statement-breakpoint
CREATE TYPE "public"."storefront_event_type" AS ENUM('block_viewed', 'block_clicked', 'block_submitted', 'assisted_add_to_cart');--> statement-breakpoint
CREATE TYPE "public"."usage_metric" AS ENUM('blocks', 'automations', 'actionable_events', 'automation_runs');--> statement-breakpoint
CREATE TABLE "action_executions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"action_type" text NOT NULL,
	"status" "action_execution_status" NOT NULL,
	"request" jsonb,
	"response" jsonb,
	"executed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"automation_id" uuid NOT NULL,
	"status" "automation_run_status" DEFAULT 'running' NOT NULL,
	"trigger_event_id" uuid,
	"context" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "automations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"block_instance_id" uuid,
	"recipe_key" text NOT NULL,
	"actions" jsonb NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" "automation_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "block_definitions" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"description" text,
	"config_schema" jsonb NOT NULL,
	"presets" jsonb NOT NULL,
	"supported_placements" "placement_location"[] NOT NULL,
	"structural_variants" text[] NOT NULL,
	"emitted_events" "storefront_event_type"[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "block_instances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"definition_key" text NOT NULL,
	"name" text NOT NULL,
	"status" "block_instance_status" DEFAULT 'inactive' NOT NULL,
	"structural_variant" text NOT NULL,
	"theme" jsonb NOT NULL,
	"config" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_rollups_daily" (
	"store_id" uuid NOT NULL,
	"block_instance_id" uuid NOT NULL,
	"day" date NOT NULL,
	"event_type" "storefront_event_type" NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "event_rollups_daily_store_id_block_instance_id_day_event_type_pk" PRIMARY KEY("store_id","block_instance_id","day","event_type")
);
--> statement-breakpoint
CREATE TABLE "events_raw" (
	"event_id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"block_instance_id" uuid NOT NULL,
	"type" "storefront_event_type" NOT NULL,
	"location" "placement_location" NOT NULL,
	"visitor_id" text NOT NULL,
	"session_id" text NOT NULL,
	"product_id" text,
	"props" jsonb,
	"occurred_at" timestamp with time zone NOT NULL,
	"ingested_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"block_instance_id" uuid NOT NULL,
	"email" text,
	"whatsapp" text,
	"consent" boolean DEFAULT false NOT NULL,
	"session_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_states" (
	"state" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "placements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"block_instance_id" uuid NOT NULL,
	"location" "placement_location" NOT NULL,
	"rules" jsonb NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"key" "plan_key" PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"limits" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipes" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"trigger" jsonb NOT NULL,
	"conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"default_actions" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tn_store_id" text NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"domain" text,
	"locale" text DEFAULT 'es' NOT NULL,
	"currency" text DEFAULT 'ARS' NOT NULL,
	"access_token_enc" text,
	"scopes" text[] DEFAULT '{}' NOT NULL,
	"plan_key" "plan_key" DEFAULT 'free' NOT NULL,
	"status" "store_status" DEFAULT 'active' NOT NULL,
	"installed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"uninstalled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "usage_counters" (
	"store_id" uuid NOT NULL,
	"period" text NOT NULL,
	"metric" "usage_metric" NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "usage_counters_store_id_period_metric_pk" PRIMARY KEY("store_id","period","metric")
);
--> statement-breakpoint
CREATE TABLE "webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid,
	"tn_event" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"payload" jsonb NOT NULL,
	"hmac_ok" boolean NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "action_executions" ADD CONSTRAINT "action_executions_run_id_automation_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."automation_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "action_executions" ADD CONSTRAINT "action_executions_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_runs" ADD CONSTRAINT "automation_runs_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_runs" ADD CONSTRAINT "automation_runs_automation_id_automations_id_fk" FOREIGN KEY ("automation_id") REFERENCES "public"."automations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automations" ADD CONSTRAINT "automations_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automations" ADD CONSTRAINT "automations_block_instance_id_block_instances_id_fk" FOREIGN KEY ("block_instance_id") REFERENCES "public"."block_instances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automations" ADD CONSTRAINT "automations_recipe_key_recipes_key_fk" FOREIGN KEY ("recipe_key") REFERENCES "public"."recipes"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block_instances" ADD CONSTRAINT "block_instances_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "block_instances" ADD CONSTRAINT "block_instances_definition_key_block_definitions_key_fk" FOREIGN KEY ("definition_key") REFERENCES "public"."block_definitions"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_rollups_daily" ADD CONSTRAINT "event_rollups_daily_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events_raw" ADD CONSTRAINT "events_raw_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "placements" ADD CONSTRAINT "placements_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "placements" ADD CONSTRAINT "placements_block_instance_id_block_instances_id_fk" FOREIGN KEY ("block_instance_id") REFERENCES "public"."block_instances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_counters" ADD CONSTRAINT "usage_counters_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "automation_runs_store_started_idx" ON "automation_runs" USING btree ("store_id","started_at");--> statement-breakpoint
CREATE INDEX "automations_store_idx" ON "automations" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "block_instances_store_idx" ON "block_instances" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "events_raw_store_occurred_idx" ON "events_raw" USING btree ("store_id","occurred_at");--> statement-breakpoint
CREATE INDEX "events_raw_session_idx" ON "events_raw" USING btree ("store_id","session_id");--> statement-breakpoint
CREATE INDEX "leads_store_idx" ON "leads" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "placements_store_location_idx" ON "placements" USING btree ("store_id","location");--> statement-breakpoint
CREATE UNIQUE INDEX "stores_tn_store_id_uq" ON "stores" USING btree ("tn_store_id");--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_events_dedupe_uq" ON "webhook_events" USING btree ("dedupe_key");