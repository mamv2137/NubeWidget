# Design — Smart Nudge

## Context

We already have: a registry-driven block catalog, a vanilla storefront runtime that renders blocks
and emits the 4 events, and a recipe/workflow engine. Smart Nudge adds a block whose *display* is
conditional on client-side buyer-intent signals, plus the runtime logic to evaluate those signals.
It must stay light (runtime is zero-dep) and self-contained (no dependency on Etapa A render-modes).

## Goals / Non-Goals

**Goals**
- A configurable offer that appears at the right moment based on real behavior.
- Client-side triggers that need no server round-trip (exit intent, scroll, idle, session views).
- One reveal per session; never annoy (dismissible, frequency-capped).
- Reuse existing events + workflow (the nudge is just another block emitting events).

**Non-Goals**
- Generic render-modes framework (Etapa A).
- Server/cross-session intent like "viewed 3× across days" (needs visitor history in config — later).
- Dynamic unique coupon generation (Etapa E); here the coupon code is configured and displayed.

## Decisions

### D1 — Display triggers are declarative + client-side
Add to `@nube/contracts` a `DisplayRules` schema attached to the nudge instance config:
```
DisplayTrigger = { kind: 'immediate' }
  | { kind: 'exit_intent' }
  | { kind: 'scroll_depth', percent: 1..100 }
  | { kind: 'idle', seconds: >=1 }
  | { kind: 'session_views', count: >=2 }      // views of THIS block in the current session
DisplayRules = { triggers: DisplayTrigger[], match: 'any'|'all', frequency: 'session'|'always' }
```
The runtime evaluates these on the storefront. `any` = reveal when the first trigger fires (typical);
`all` = require all. `session_views` reuses the runtime's own view tracking. _Alternative: server-side
rules — rejected for v1 (exit/scroll/idle are inherently client-side; no round-trip needed)._

### D2 — Runtime reveals once per session, deduped
The nudge block is delivered in `/runtime/v1/config` like any block, but its render template mounts
**hidden** and a trigger-evaluator reveals it when rules match. On reveal it emits `block_viewed`
(so metrics/recipes see it). With `frequency: 'session'`, a `sessionStorage` key
(`nw_nudge_<instance_id>`) prevents re-showing after dismissal/conversion in the same session.

### D3 — Self-contained presentation (toast/inline)
The nudge renders as a dismissible **corner toast** (default) or **inline** (structural variant),
styled with the same theme tokens, inside its own Shadow DOM. No generic overlay/portal framework —
just fixed-position CSS in the component. Etapa A will later let any block opt into bar/floating/
overlay; the nudge migrates to that when it lands.

### D4 — Offer + capture, wired to existing events/engine
Config: `{ headline, message, ctaText, offer: { kind: 'none'|'coupon'|'free_shipping', couponCode? },
captureContact?: 'none'|'email'|'whatsapp' }`. CTA click → `block_clicked`; contact submit →
`block_submitted` (drives the existing `left-contact` recipe). Coupon is shown from `couponCode`;
real issuance is Etapa E (the offer shape already anticipates it).

### D5 — Reuses block-instances; no schema/migration
Smart Nudge is a normal `block_instances` row (`definition_key='smart-nudge'`), with `config`
carrying offer + `displayRules`. Placement uses the existing `pdp`/`cart` rules. No DB change.

## Risks / Trade-offs
- **Annoyance / UX** → default to one-per-session + dismissible + sensible trigger defaults (exit
  intent or scroll 50%). Frequency cap is part of the contract.
- **Exit-intent on mobile** (no mouseleave) → fall back to scroll-up / back-button heuristic; document
  that exit_intent is desktop-first and pair it with scroll_depth for mobile.
- **Self-contained presentation now, generic later** → minor rework when Etapa A lands; acceptable to
  ship the differentiator sooner.
- **CLS / layout shift** → toast is fixed-position (no reflow); inline variant reserves space.

## Migration Plan
Additive only. New block definition + contract + runtime template. Seed the new definition into
`block_definitions` (existing sync). Rebuild the runtime bundle. No data migration.

## Open Questions
- Default trigger preset for the base nudge (exit_intent vs scroll 50%)? → start with `any` of
  [exit_intent, scroll_depth 60%], session frequency.
- Should `session_views` count across PDPs or per-product? → per session, any PDP (revisit with data).
