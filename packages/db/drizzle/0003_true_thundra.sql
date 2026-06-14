ALTER TYPE "public"."placement_location" ADD VALUE IF NOT EXISTS 'global';--> statement-breakpoint
ALTER TABLE "placements" ADD COLUMN IF NOT EXISTS "render_mode" text DEFAULT 'inline' NOT NULL;
