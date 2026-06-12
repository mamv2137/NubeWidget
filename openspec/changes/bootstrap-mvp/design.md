# Design — Bootstrap MVP

## Context

Greenfield SaaS for Tiendanube merchants. Three runtime surfaces with very different constraints:
the **Dashboard** (React, server-rendered, behind merchant session), the **Storefront Runtime**
(runs on the merchant's public storefront, must be tiny and React-free), and the **Workflow Engine**
(event-driven background processing). They must stay decoupled but type-safe. The riskiest pieces
are the storefront runtime (size/perf, third-party DOM) and the workflow engine (correctness of
delayed/aggregate triggers). Verified Tiendanube facts that shape the design:

- OAuth Authorization Code; **access tokens never expire** (invalidated only on reinstall/uninstall).
  → No refresh machinery; encrypt-at-rest, invalidate on `app/uninstalled` and on API 401.
- Storefront script is **registered via the Partners Portal** at app level (legacy `POST /scripts`
  no longer registers). Tiendanube injects it with `?store={id}`; location is `store` (whole
  storefront incl. PDP+cart) or `checkout`. → **PDP vs cart is detected client-side.**
- Webhooks: `POST /webhooks {event,url}`, verified via `x-linkedstore-hmac-sha256`
  (HMAC-SHA256 of the raw body with the app client secret).

## Goals / Non-Goals

**Goals:**
- Spec-first, modular foundation that makes adding a new block / event / action a registry entry.
- Strong typing across surfaces via a single shared `@nube/contracts` package (Zod-first).
- Multi-tenant isolation by `store_id` with RLS.
- Lightweight storefront runtime (target loader < 3KB gz, runtime < ~15KB gz, zero React).
- Generic recipe engine that interprets declarative recipe specs (no per-recipe hardcoding).
- Observability from day 1 (structured logs with `store_id` + `request_id`).

**Non-Goals (MVP):** free-form drag-and-drop, page-builder/canvas, checkout blocks, advanced AI,
A/B testing, WhatsApp Business API (use `wa.me` links).

## Decisions

### D1 — Monorepo (Turborepo + pnpm), packages share only contracts
Single repo, `apps/dashboard` + `packages/*`. The block lives in 3 registry slots keyed by the same
`key`: **definition/config** (`@nube/blocks`, pure data + Zod, shared), **render template**
(`@nube/runtime`, vanilla/Web Component), **editor controls** (dashboard, React). Adding a block =
one entry per registry, all indexed by `key`. _Alternative: single Next app — rejected; the
storefront runtime must not pull the Next/React bundle._

### D2 — Tenant = store, isolation by `store_id`
Every tenant-scoped table carries `store_id`. **Primary isolation is explicit `store_id` filtering
in the service layer** (`withStore` sets `app.store_id` AND every query filters `eq(store_id)`).
RLS (policies + `FORCE`) is a **defense-in-depth backstop**, NOT the primary mechanism.

> ⚠️ Reality on Supabase: the default `postgres` connection role has the `BYPASSRLS` attribute, so
> it ignores RLS entirely (FORCE only binds the table *owner*, not a BYPASSRLS role). Verified:
> `current_user=postgres, rolsuper=false, rolbypassrls=true`. Therefore the RLS layer is currently
> inert for the app connection — isolation rests on the explicit filters. **For production, connect
> the app as a dedicated `NOBYPASSRLS NOSUPERUSER` role (e.g. `app_runtime`) so the RLS backstop
> actually engages.** Tracked as a follow-up (see Open Questions). The dashboard is a **standalone external Next.js app** (NOT embedded in the
TN admin): after install, an app link appears in the merchant admin and opens our app in a new tab.
The session is established by the OAuth install/callback (already-approved apps re-auth instantly),
stored as a signed cookie — **no standalone email/password auth in MVP**. _Alternative: Supabase
Auth standalone — rejected for MVP (duplicate auth surface)._

### D2b — One component system everywhere: shadcn/ui
The dashboard is a standalone app with full UI freedom, so we standardize on **shadcn/ui as the
single component library across the entire product** — no Nimbus, no second visual language. The
storefront runtime shares NONE of this: it is self-contained vanilla (Web Components + CSS), and any
UI primitive it needs is hand-built inside the bundle (Design D6) to stay light and dependency-free.

### D2c — Editor scope: 3 tabs; automations are separate
The block editor has exactly **3 tabs — Contenido / Estilo / Ubicación**. Automations live in their
OWN dashboard section (Workflows), never inside the block editor: visual configuration and
event/automation logic stay decoupled. The editor's live preview is **static in F2** (sample
HTML/screenshot); the real runtime render is wired in F3 once the runtime bundle exists.

### D3 — Events: actionable vs passive
`block_viewed` is high-volume and merchant-uncontrolled → goes to **`event_rollups_daily`** only and
never counts against plan limits. Actionable events (`block_clicked`, `block_submitted`,
`assisted_add_to_cart`, plus `automation_run`) are metered in `usage_counters` and may be soft-capped.
Raw events stored in `events_raw` with a TTL/partition for debugging + recent workflow context.
_Alternative: count everything — rejected (churn risk, unbounded store)._

### D4 — Ingestion is decoupled from processing via Inngest
`POST /ingest/v1/events` (edge): validate (Zod) → idempotent insert keyed by `event_id` → emit
`nube/event.ingested`. Inngest fans out to (a) rollup incrementer, (b) usage metering, (c) workflow
evaluation. This keeps the hot ingest path thin and makes processing retryable/observable.

> **MVP execution note (revised):** to avoid a third external infra dependency for the MVP,
> the engine runs **immediate** and **aggregate** recipes via Next.js `after()` from the ingest
> route (post-response, same deployment, zero extra infra). **Delayed/absence** recipes
> ("interacted, no add-to-cart within 30m") need durable scheduling → kept as a documented
> follow-up via an Inngest/cron adapter. The engine core is pure functions (testable, infra-free);
> the scheduler is a thin adapter. This honors D5's extensibility while shipping 4 of 5 MVP recipes now.

### D5 — Workflow engine interprets declarative recipe specs
A `Recipe` = `{ trigger, conditions?, actions[] }` (Zod). The engine is a single generic Inngest
function that, on `nube/event.ingested`, loads active `automations` for that store/block, evaluates
triggers — including delayed ("interacted, no add-to-cart within 30m" via `step.sleep` +
re-check) and aggregate ("viewed N times without converting" via rollups/session counters) — and on
match opens an `automation_run` that executes `actions[]` through the **action registry**. Each
action implements `ActionHandler { type; schema; execute(ctx, input) }`. _Alternative: per-recipe
hardcoded functions — rejected (violates the registry principle / extensibility)._

### D6 — Storefront runtime: loader + lazy bundle + Web Components
Partners-Portal-registered `loader.js` (tiny): reads `store` from its own script `src` query param,
detects context (PDP/cart) client-side, calls `/runtime/v1/config?store=&location=&product_id=`
(edge, cached). If blocks exist, lazy-loads the main runtime bundle, mounts each block as a Web
Component, applies `theme` tokens as CSS custom properties, and wires events via
`navigator.sendBeacon` (batched). `assisted_add_to_cart` is a heuristic: our block CTA click +
an add-to-cart in the same session (hook TN add-to-cart / `LS`), reconciled later with `order/*`
webhooks if needed. Rationale for Web Components + Shadow DOM (vs iframe / scoped classes) is
recorded in `docs/adr/0001-web-components-storefront-runtime.md`.

### D7 — Contracts-first
All cross-surface payloads are Zod schemas in `@nube/contracts`: `StorefrontEvent`, `RuntimeConfig`,
`BlockConfig`/`ThemeTokens`, `RecipeSpec`/`ActionSpec`, domain events, and API DTOs. Types are
inferred from Zod (`z.infer`) — one source of truth, validated at every boundary.

## Data Model (Drizzle / Postgres, RLS by store_id)

- `stores`, `plans`, `usage_counters`
- `block_definitions` (catalog), `block_instances`, `placements`
- `events_raw` (TTL), `event_rollups_daily`, `leads` (PII)
- `recipes` (catalog), `automations`, `automation_runs`, `action_executions`
- `webhook_events` (idempotency), `oauth_states` (CSRF)

(Full column list in `proposal.md` Impact + the `@nube/db` schema.)

## Risks / Trade-offs

- **Storefront DOM coupling** (theme selectors vary per Tiendanube theme) → ship per-context default
  anchors + allow a configurable CSS selector per placement; degrade gracefully if anchor missing.
- **`assisted_add_to_cart` accuracy** (heuristic) → document as best-effort; reconcile with order
  webhooks post-MVP.
- **Event volume** → rollups + TTL on raw; ingest path does minimal work and offloads to Inngest.
- **Token at rest** → encrypt with a server-side key (libsodium/`crypto`), never expose to client.
- **Coupon creation via TN API** depends on granted scopes → verify scopes at install; surface a
  clear error if the coupon action is unavailable.
- **Bounded editor vs flexibility** → constrain via the block's Zod config schema; the editor can
  only emit values the schema allows, protecting the block's purpose.

## Migration Plan

Greenfield. Order: contracts → db schema + migrations → tiendanube/OAuth → catalog + instances →
runtime → ingestion → workflow engine → plans/dashboard polish. Each is independently deployable;
edge endpoints and the Inngest function can ship behind feature gates. Rollback = drop the change's
migrations (no prod data yet).

## Open Questions

- Hosting target assumed **Vercel** (edge runtime for config/ingest + Inngest endpoint) — confirm.
- Email provider for the `email` action (Resend assumed) — confirm.
- Exact Tiendanube API version pin (`/v1/{store}` vs dated versions) — verify against Partners app.
