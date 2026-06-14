# Add Render Modes — decouple presentation from content

## Why

Today every block mounts **inline** (in the page flow at an anchor). Widgets that need a different
presentation — sticky bars, floating buttons, modal overlays — have no first-class support, so each
one reinvents positioning ad-hoc (Smart Nudge self-positions as a fixed toast; content-modal builds
its own overlay inside its shadow root, which already caused a CSS-variable bug). This duplication
grows with every new widget. A single `render_mode` capability removes it and unlocks the ~9 T2
widgets (bars, floating, popups) from `docs/wagy_blocks.md`.

This is **Etapa A** of the widget roadmap, and its **scope is intentionally reduced**: the recently
merged NubeSDK slot anchors already solve fine-grained *inline* positioning (17 PDP slots, 6 cart
slots), so `render_mode` only owns what a slot **cannot** express — fixed/portal positioning. See
`docs/wagy_blocks.md` → "Ajuste: render_mode con slots SDK (2026-06-13)".

## What Changes

- New per-placement field **`render_mode`**, sibling of `anchor`, default **`inline`** (backward
  compatible — every existing placement behaves exactly as today).
- Four modes:
  - `inline` (default): runtime mounts into the chosen slot, in flow. Anchor/slot decides *where*.
  - `sticky`: runtime renders a pinned full-width bar (top/bottom), attached to `document.body`.
  - `floating`: runtime renders a fixed corner container (bubble/button), attached to `document.body`.
  - `overlay`: runtime provides a portal wrapper carrying the theme CSS vars (`--nw-*`) + a scrim;
    the widget's trigger renders inline in the slot. Generalizes the content-modal fix.
- For `sticky`/`floating`/`overlay`, the runtime attaches the fixed container to `document.body`
  (NOT the slot) to avoid the `position:fixed` + transformed-ancestor gotcha (ADR 0001); the
  anchor/slot is ignored for visual position (still used for the `overlay` trigger).
- New placement **location `global`** (site-wide, present on every page via slots like
  `after_header`/`before_footer`) in addition to `pdp`/`cart`.
- **Migrate existing widgets** to render_mode: Smart Nudge → `floating`; content-modal → `overlay`
  (its overlay logic moves to the runtime portal wrapper); bundle/trust/lead-capture stay `inline`.
- Editor: a `render_mode` picker in the placement editor; the slot/anchor picker is hidden or
  marked "no aplica" for non-inline modes (only the `overlay` trigger uses the slot).

Non-goals (deferred): `action-bar` with real add-to-cart (phase 2 — cart API/NubeSDK); coupon
gamification overlays (Etapa E); **drag-and-drop** (the current DnD is wrongly implemented and will
be revisited as a separate change).

## Capabilities

### New Capabilities
- `render-modes`: the `render_mode` field, the four presentation modes and their runtime mounting
  semantics (body-attach for fixed modes, theme-var portal + scrim for overlay), and the `global`
  location.

### Modified Capabilities
- `placement`: a placement carries `render_mode` (default `inline`) and may target location `global`.
- `storefront-runtime`: the runtime selects how to mount each block based on its `render_mode`.
- `dashboard`: the placement editor exposes a render-mode picker and adapts the anchor picker per mode.

## Impact

- `@nube/contracts`: add `RenderMode` enum + `render_mode` to `Placement`, `UpsertPlacementInput`,
  `RenderableBlock`; add `global` to `PlacementLocation`.
- `@nube/db`: migration — add `render_mode` column to `placements` (default `inline`).
- `@nube/runtime`: mount dispatcher by `render_mode` (inline = current path; sticky/floating = fixed
  wrappers on `body`; overlay = portal wrapper carrying theme vars + scrim). Migrate Smart Nudge and
  content-modal to declare their mode and drop self-positioning.
- `apps/dashboard`: placement editor render-mode picker; runtime config resolver passes `render_mode`.
- Backward compatible: existing placements default to `inline`; no behavior change for current blocks
  until re-saved.
