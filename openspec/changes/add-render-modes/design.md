# Design — Add Render Modes

## Context

The storefront runtime mounts each block as an isolated Web Component at an anchor, **inline** in
the page flow (`packages/runtime/src/anchors.ts` + `smart-block.ts`). The recently merged NubeSDK
slot anchors (`@nube/contracts/nube-slots.ts`) made inline positioning rich and precise: a placement
stores an `anchor` selector (a `data-nubesdk-slot=…` slot, or a legacy hook), and `resolveAnchor`
appends inside the slot.

What's still missing is **non-inline presentation**: sticky bars, floating corner widgets, modal
overlays. Two widgets already fake it: Smart Nudge sets `:host{position:fixed}` for a toast, and
content-modal builds a fixed overlay inside its own shadow root (which broke because CSS custom
properties don't inherit across the shadow tree — fixed in `content-modal.ts`, documented in
ADR 0001). Every new bar/floating/overlay widget would repeat this. We need one place that owns
positioning, keyed off a per-placement `render_mode`.

Constraints: storefront runtime is vanilla (zero React), Shadow-DOM isolated, must stay light
(`runtime.js` ~14kb). Backward compatibility is mandatory — existing placements must keep rendering
identically.

## Goals / Non-Goals

**Goals:**
- A `render_mode` field that decouples *how a widget is presented* from *what it renders*.
- Four modes: `inline` (default), `sticky`, `floating`, `overlay`. Runtime owns the positioning.
- Add `global` placement location (site-wide).
- Migrate Smart Nudge (→ `floating`) and content-modal (→ `overlay`) onto the generic mechanism,
  deleting their bespoke positioning.
- Fully backward compatible: unset `render_mode` ⇒ `inline` ⇒ today's behavior.

**Non-Goals:**
- Fine-grained inline positioning — already solved by NubeSDK slots; `render_mode=inline` defers to
  the slot picker.
- `action-bar` with real add-to-cart (needs cart API / NubeSDK — phase 2).
- Coupon-gamification overlays (Etapa E).
- Drag-and-drop placement editing (current implementation is wrong; revisited separately).

## Decisions

### D1 — `render_mode` is a placement attribute, sibling of `anchor`
A block instance can render differently per placement (e.g. inline on PDP, floating site-wide), so
the mode belongs on the **placement**, not the instance. It travels to the runtime on
`RenderableBlock` alongside `anchor`. New `RenderMode = "inline" | "sticky" | "floating" | "overlay"`
in `@nube/contracts`, default `inline`.
*Alternative considered:* a per-definition mode (on the block) — rejected: less flexible and would
duplicate a block per presentation.

### D2 — Runtime dispatches mounting by mode; fixed modes attach to `document.body`
`mount()` (in `runtime.ts`) chooses the strategy:
- `inline` → unchanged: `resolveAnchor` + `insertAt` (slot append / legacy after).
- `sticky` / `floating` → build a positioned wrapper and append it to **`document.body`**, NOT the
  slot. Reason: `position:fixed` is relative to the nearest ancestor with `transform`/`filter`/
  `perspective`; theme slots may sit under such an ancestor (ADR 0001). Body is the safe mount.
- `overlay` → render the **trigger** inline at the slot (so the merchant controls where the button
  appears), and append the scrim+dialog **portal** to `document.body`.

The anchor/slot is therefore only meaningful for `inline` and for the `overlay` *trigger*; for
`sticky`/`floating` it's ignored for visual position.

### D3 — Positioning wrappers live in the runtime, theming via existing CSS vars
The Web Component already applies `ThemeTokens` as `--nw-*` vars on `.nw-root`. For fixed modes the
wrapper is a host-level concern: we keep one `<nube-smart-block>` per block and position the **host
element** (`:host{position:fixed/sticky; …}`) via mode-specific CSS injected into the shadow root —
the same approach Smart Nudge already uses for its toast, now generalized into shared CSS keyed by a
host class (`nw-mode-floating`, `nw-mode-sticky`). The block content keeps inheriting `--nw-*`
because it stays inside `.nw-root`.

For `overlay`, the host stays inline (it holds the trigger); the dialog is a portal. To keep the
portal inheriting `--nw-*`, the portal is built **inside `.nw-root`** (as content-modal now does)
and made `position:fixed` — it covers the viewport while inheriting the theme vars. This makes the
overlay wrapper a reusable runtime helper instead of per-widget code.

*Alternative considered:* a single page-level portal container outside all shadow roots — rejected:
loses per-block theme-var inheritance and Shadow-DOM isolation.

### D4 — `block_viewed` semantics per mode
- `inline`/`sticky`/`floating`: emit on first visibility via the existing `IntersectionObserver`.
- `overlay`: the host (trigger) is what's observed; the dialog opening keeps emitting `block_clicked`
  (as content-modal does). No change to the event contract.

### D5 — `global` location
Add `global` to `PlacementLocation`. The loader/runtime-config resolver treats `global` placements as
matching on every page (PDP, cart, and others), using site-wide slots (`after_header`,
`before_footer`, `before_main_content`) for `inline`, or body-attach for fixed modes. MVP: the loader
already runs per page; `global` simply isn't filtered out by page type.

### D6 — Editor: render-mode picker gates the anchor picker
The placement editor adds a small mode picker. When mode ≠ `inline`, the slot/anchor picker is hidden
(or shown as "no aplica") — except `overlay`, where the slot still positions the trigger. Keeps the
UI honest about what each control does.

## Risks / Trade-offs

- **Fixed modes under transformed ancestors** → mitigated by attaching to `document.body` (D2); if a
  theme transforms `<body>` itself (rare), the widget degrades to top-of-viewport — acceptable and
  logged.
- **Multiple sticky bars stacking / overlapping the theme header** → MVP renders one bar per top/
  bottom edge; if several exist, highest `priority` wins per edge, others fall back to inline. Log
  the demotion (no silent drop).
- **Backward compatibility** → `render_mode` defaults to `inline` at every layer (column default,
  Zod default, runtime fallback); existing placements are untouched until re-saved.
- **Overlay scroll-lock / focus trap** → MVP keeps it simple (scrim click + Esc close, no full focus
  trap); accessibility hardening is a follow-up, noted in tasks.

## Migration Plan

1. Contracts: add `RenderMode` + `render_mode` fields + `global` location (defaults keep it inert).
2. DB migration: `placements.render_mode` column default `'inline'`.
3. Runtime: mode dispatcher + shared positioning CSS; keep `inline` path identical.
4. Migrate Smart Nudge (`floating`) and content-modal (`overlay`) to the shared mechanism; delete
   their bespoke positioning. Rebuild bundle, confirm size stays light.
5. Editor: render-mode picker + anchor-picker gating; resolver passes `render_mode` through.
6. Re-seed not required (no new block definition). Verify existing placements still render inline.

Rollback: the column default and Zod default make `inline` the floor; reverting the runtime
dispatcher to the inline-only path restores prior behavior without data changes.

## Open Questions

- Should `sticky` bars push the theme header down (reserve space) or overlay it? MVP: overlay with a
  small top offset; revisit per-theme.
- Does `global` need its own anchor preset list, or reuse PDP/cart site-wide slots? MVP: reuse the
  site-wide slots (`after_header`/`before_footer`).
