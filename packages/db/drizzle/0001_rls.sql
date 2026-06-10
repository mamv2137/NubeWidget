-- Row Level Security: tenant isolation by store_id.
--
-- Strategy (see @nube/db client helpers):
--   * withStore(storeId, fn)  -> sets app.store_id; tenant statements see only their rows.
--   * withSystem(fn)          -> sets app.is_system='on'; for legitimate cross-tenant ops
--                                (install provisioning, webhook store resolution, ingest).
-- FORCE ROW LEVEL SECURITY makes the policies apply even to the table owner, so the
-- application's single connection role is genuinely constrained unless it opts into a context.

CREATE SCHEMA IF NOT EXISTS app;

CREATE OR REPLACE FUNCTION app.current_store() RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('app.store_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.is_system() RETURNS boolean
  LANGUAGE sql STABLE AS $$
    SELECT COALESCE(current_setting('app.is_system', true), 'off') = 'on'
$$;

-- stores: tenant key is the row id itself.
ALTER TABLE "stores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "stores" FORCE ROW LEVEL SECURITY;
CREATE POLICY "stores_tenant" ON "stores"
  USING (id = app.current_store() OR app.is_system())
  WITH CHECK (id = app.current_store() OR app.is_system());

-- Tenant tables keyed by store_id.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'usage_counters','block_instances','placements','events_raw',
    'event_rollups_daily','leads','automations','automation_runs','action_executions'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING (store_id = app.current_store() OR app.is_system()) WITH CHECK (store_id = app.current_store() OR app.is_system())',
      t || '_tenant', t
    );
  END LOOP;
END $$;

-- System-only tables: never tenant-readable; only reachable via withSystem().
ALTER TABLE "webhook_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "webhook_events" FORCE ROW LEVEL SECURITY;
CREATE POLICY "webhook_events_system" ON "webhook_events"
  USING (app.is_system()) WITH CHECK (app.is_system());

ALTER TABLE "oauth_states" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "oauth_states" FORCE ROW LEVEL SECURITY;
CREATE POLICY "oauth_states_system" ON "oauth_states"
  USING (app.is_system()) WITH CHECK (app.is_system());

-- Catalog tables (plans, block_definitions, recipes) are global, non-tenant config:
-- left without RLS. They are written by seed/system and read by all tenants.