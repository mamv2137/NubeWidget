# Tasks — Bootstrap MVP

## 1. Foundation (monorepo + contracts + db)

- [x] 1.1 Scaffold monorepo: pnpm workspace, Turborepo, base tsconfig, lint, .gitignore, .env.example
- [x] 1.2 `@nube/contracts`: Zod schemas + inferred types for StorefrontEvent, RuntimeConfig, BlockConfig/ThemeTokens, RecipeSpec/ActionSpec, domain events, API DTOs
- [x] 1.3 `@nube/observability`: structured logger (store_id + request_id), error helpers
- [x] 1.4 `@nube/db`: Drizzle schema for all tables (stores, plans, usage_counters, block_definitions, block_instances, placements, events_raw, event_rollups_daily, leads, recipes, automations, automation_runs, action_executions, webhook_events, oauth_states)
- [x] 1.5 RLS policies by store_id + initial migration; seed default plan + recipe catalog

## 2. Store onboarding (OAuth + webhooks)

- [x] 2.1 `@nube/tiendanube`: API client, OAuth helpers (authorize URL, token exchange), HMAC webhook verify
- [x] 2.2 `/api/auth/install` → redirect with CSRF state; persist oauth_states
- [x] 2.3 `/api/auth/callback` → exchange code, encrypt+store token, provision store, assign default plan
- [x] 2.4 Subscribe required webhooks on install; activate storefront loader for the store (loader registered via Partners Portal — no per-store API call needed)
- [x] 2.5 `/api/webhooks/tiendanube` → HMAC verify, idempotent processing, handle app/uninstalled

## 3. Block catalog + instances + placement

- [x] 3.1 `@nube/blocks`: definition registry (key, version, config schema, presets, placements, events) with the 3 MVP blocks
- [x] 3.2 `/api/catalog` returns definitions + presets
- [x] 3.3 Block instances CRUD (`/api/blocks`) with config validation against definition schema + tenant scoping
- [x] 3.4 Placement CRUD (`/api/placements`) with pdp/cart + product/category/tag rules
- [x] 3.5 Dashboard (shadcn): block list + status toggle + create-from-preset + bounded editor (3 tabs Contenido/Estilo/Ubicación, static preview) for the first block

## 4. Storefront runtime

- [x] 4.1 `@nube/runtime`: loader (reads ?store, detects PDP/cart, fetches config, lazy-loads bundle); esbuild build
- [x] 4.2 `/runtime/v1/config` edge endpoint: resolve active instances + placements + theme for store/location/product
- [x] 4.3 Render templates per block key as Web Components; apply theme tokens as CSS vars; graceful missing-anchor handling
- [x] 4.4 Render the first block end-to-end on a PDP

## 5. Event ingestion

- [x] 5.1 Client event emitter in runtime (batched, sendBeacon, text/plain for CORS-simple) for the 4 events
- [x] 5.2 `/ingest/v1/events` endpoint: validate, idempotent insert by event_id, tenant-safe
- [x] 5.3 Rollup increment + actionable-event metering inline (idempotent); `nube/event.ingested` emission deferred to F5 with the Inngest engine
- [x] 5.4 Dashboard basic metrics from rollups (`/api/metrics` + editor metrics card)

## 6. Workflow engine + actions

- [x] 6.1 `@nube/workflow`: generic recipe interpreter (immediate + aggregate inline via Next `after()`; absence/delayed deferred to a scheduler adapter — Design D5 MVP note)
- [x] 6.2 Action registry interface + handlers (`webhook_out`, `email` functional; `whatsapp_link`, `toggle_block` working; `activate_coupon` stub for F6)
- [x] 6.3 Automations CRUD (`/api/automations`, `/api/automations/[id]`) + recipe catalog (`/api/recipes`)
- [x] 6.4 Recipe end-to-end verified: left-contact → webhook_out (templated) → run `completed` + action_execution `success`
- [x] 6.5 Dashboard automation-run history (`/api/automation-runs` + Automatizaciones page) + run metering

## 7. Plans + polish

- [ ] 7.1 Plan limit enforcement (blocks, automations) + actionable-event soft cap
- [ ] 7.2 `/api/usage` + dashboard usage view
- [ ] 7.3 Remaining MVP blocks (trust-benefits, lead-capture) + remaining MVP recipes/actions (whatsapp_link, activate_coupon, toggle_block)
- [ ] 7.4 End-to-end smoke: install → create block → render on PDP → emit events → recipe run visible
