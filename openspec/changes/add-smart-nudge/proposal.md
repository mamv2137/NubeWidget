# Add Smart Nudge — intent-driven offer block

## Why

Our competitor analysis (`docs/wagy_blocks.md`) shows the reference catalog (Wigy) is broad but
**static**: widgets render the same for everyone. Our defensible edge is the event + workflow engine
we already shipped (F4/F5). The **Smart Nudge** packages that edge into a single block: an offer that
stays hidden and appears (or changes) based on the visitor's real behavior — exit intent, scroll
depth, idle, or "viewed N times without converting". This is something purely-visual widget apps
cannot do, and it directly lifts conversion on hesitating buyers.

This is **Etapa D** of the widget roadmap. It is intentionally self-contained: it ships its own
lightweight presentation (dismissible toast / inline reveal) and **client-side display triggers**, so
it does not depend on the generic render-modes capability (Etapa A), which will later generalize the
presentation. Real per-visitor coupon issuance is **Etapa E**; here the offer reveals a configured
coupon code.

## What Changes

- New Smart Block `smart-nudge` in the catalog: an offer card (headline, message, optional coupon
  code, CTA, optional contact capture) that is **hidden by default** and revealed by a display trigger.
- A declarative **display-trigger** spec (client-side, in `@nube/contracts`): `exit_intent`,
  `scroll_depth`, `idle`, `session_views`. Evaluated by the storefront runtime.
- Storefront runtime extension: evaluate display triggers, reveal the nudge **once per session**
  (deduped via `sessionStorage`), and emit events (`block_viewed` on reveal, `block_clicked`,
  `block_submitted`).
- Dashboard editor support for the new block + its display rules (generated from `contentFields`).
- The nudge participates in the existing workflow engine: its `block_clicked`/`block_submitted`
  events can drive recipes (e.g. lead capture, follow-up), and `toggle_block` can target it.

Non-goals (deferred): generic render-modes (bar/floating/overlay) → Etapa A; dynamic per-visitor
coupon issuance via Tiendanube API → Etapa E; cross-session/server-side intent ("returning visitor")
beyond what runtime config already supports → later.

## Capabilities

### New Capabilities
- `smart-nudge`: an intent-driven offer block — display-trigger semantics, presentation, offer config, and events.

### Modified Capabilities
- `storefront-runtime`: runtime gains client-side display-trigger evaluation and one-per-session reveal for nudge blocks.

## Impact

- `@nube/contracts`: add `DisplayTrigger`/`DisplayRules` schema; extend nudge block config.
- `@nube/blocks`: add the `smart-nudge` definition (config schema, presets, contentFields).
- `@nube/runtime`: add the nudge render template + trigger evaluators + reveal/dedup logic.
- `apps/dashboard`: editor renders the display-rules controls; no API changes (reuses block instances CRUD).
- No new external dependency or DB migration (uses existing `block_instances`/`events_raw`).
