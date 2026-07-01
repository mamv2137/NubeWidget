-- Order projection (fed by Tiendanube order webhooks + REST detail) and per-line
-- attribution to widgets, powering "assisted revenue" metrics.

CREATE TABLE IF NOT EXISTS "orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "tn_order_id" text NOT NULL,
  "number" text,
  "currency" text NOT NULL DEFAULT 'ARS',
  "total_cents" integer NOT NULL DEFAULT 0,
  "payment_status" text,
  "status" text,
  "placed_at" timestamptz NOT NULL,
  "raw" jsonb,
  "ingested_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "orders_store_tn_order_uq" ON "orders" ("store_id","tn_order_id");
CREATE INDEX IF NOT EXISTS "orders_store_placed_idx" ON "orders" ("store_id","placed_at");

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "tn_product_id" text,
  "tn_variant_id" text,
  "quantity" integer NOT NULL DEFAULT 1,
  "unit_price_cents" integer NOT NULL DEFAULT 0,
  "line_total_cents" integer NOT NULL DEFAULT 0,
  "attributed_block_instance_id" uuid,
  "attributed_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "order_items_store_idx" ON "order_items" ("store_id");
CREATE INDEX IF NOT EXISTS "order_items_order_idx" ON "order_items" ("order_id");
CREATE INDEX IF NOT EXISTS "order_items_attributed_idx" ON "order_items" ("store_id","attributed_block_instance_id");

-- Ensure the RLS helpers exist (idempotent; mirrors 0001_rls) so this migration is
-- self-contained regardless of how 0001 was applied.
CREATE SCHEMA IF NOT EXISTS app;

CREATE OR REPLACE FUNCTION app.current_store() RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('app.store_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.is_system() RETURNS boolean
  LANGUAGE sql STABLE AS $$
    SELECT COALESCE(current_setting('app.is_system', true), 'off') = 'on'
$$;

-- Tenant isolation for the new tables (store_id keyed).
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['orders','order_items']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING (store_id = app.current_store() OR app.is_system()) WITH CHECK (store_id = app.current_store() OR app.is_system())',
      t || '_tenant', t
    );
  END LOOP;
END $$;
