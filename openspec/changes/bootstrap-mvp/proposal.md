# Bootstrap MVP — NubeWidgets

## Why

Mid-size Tiendanube brands lack a controlled way to add high-converting visual blocks to PDP and
cart and to act on buyer intent automatically. They either hire dev work for one-off blocks or use
generic page-builders that break brand consistency and don't measure or automate anything. We need
a spec-first, modular foundation that lets a merchant install the app, drop white-label Smart Blocks
into their storefront, measure interactions, and trigger recipe-based automations — without us
hardcoding per-block logic everywhere.

## What Changes

- Establish the monorepo, shared contracts, data model, and the three decoupled surfaces
  (Dashboard, Storefront Runtime, Workflow Engine) that share only type contracts.
- Tiendanube OAuth install flow → multi-tenant store onboarding (token storage, webhook
  subscription, storefront loader activation).
- A registry-driven Smart Block catalog with 3 MVP blocks: `bundle-cross-sell`,
  `trust-benefits`, `lead-capture` (coupon unlock).
- Per-store block instances with a **bounded** visual/structural editor (colors, typography,
  radius, spacing, shadows, simple animations, limited structural variants).
- Placement on PDP and cart with rules by product / category / tag.
- Storefront runtime that renders blocks and emits the 4 events: `block_viewed`,
  `block_clicked`, `block_submitted`, `assisted_add_to_cart`.
- Event ingestion: passive views aggregated into rollups; actionable events metered against plan.
- A generic recipe-based workflow engine (Inngest) with a pluggable action registry
  (webhook, email, whatsapp-link, coupon/rule, toggle-block); ship at least one recipe end-to-end.
- Dashboard: block list + status, bounded editor, basic metrics, automation-run history, plan usage.
- Subscription plans with limits on blocks, automations, and actionable events.

Non-goals (explicitly out of MVP): free drag-and-drop / page-builder / n8n-style canvas,
checkout blocks, advanced AI, A/B testing, WhatsApp Business API (MVP uses `wa.me` links).

## Capabilities

### New Capabilities
- `store-onboarding`: OAuth install, multi-tenant store provisioning, token lifecycle, webhook subscription, storefront loader activation.
- `block-catalog`: System-level Smart Block definitions, presets, and config schemas (registry-driven).
- `block-instances`: Per-store configured blocks with bounded visual/structural customization.
- `placement`: Rules deciding where a block instance renders (pdp/cart + product/category/tag).
- `storefront-runtime`: Lightweight runtime that resolves config, renders blocks, and emits events.
- `event-ingestion`: Capture, validation, dedupe, raw store with TTL, and aggregated rollups.
- `workflow-engine`: Generic recipe interpreter that matches triggers and orchestrates automation runs.
- `actions`: Pluggable action registry executed by automation runs.
- `dashboard`: Merchant-facing admin (list, bounded editor, metrics, run history, usage).
- `billing-plans`: Subscription plans, limits, and usage metering.

### Modified Capabilities
- _None — greenfield project._

## Impact

- New monorepo: `apps/dashboard` (Next.js 15) + packages `@nube/{contracts,db,blocks,runtime,tiendanube,workflow,ui,observability}`.
- New external dependencies: Supabase Postgres, Drizzle, Inngest, Tiendanube API (OAuth, Scripts via Partners Portal, Webhooks, Coupons).
- New data model (multi-tenant, RLS by `store_id`) and migrations.
- Public edge endpoints: `/runtime/v1/config`, `/ingest/v1/events`; plus OAuth and webhook receivers.
