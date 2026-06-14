# Tasks — Add Render Modes

## 1. Contracts (`@nube/contracts`)

- [x] 1.1 Add `RenderMode = z.enum(["inline","sticky","floating","overlay"]).default("inline")`; export the type.
- [x] 1.2 Add `global` to `PlacementLocation`.
- [x] 1.3 Add `render_mode` to `Placement`, `UpsertPlacementInput`, and `RenderableBlock` (default `inline`).
- [x] 1.4 Typecheck `@nube/contracts`; confirm defaults make the field optional/backward compatible.

## 2. Database (`@nube/db`)

- [x] 2.1 Add `render_mode` text column to `placements` with default `'inline'` (NOT NULL).
- [x] 2.2 Generate + apply the Drizzle migration; verify existing rows backfill to `inline`.

## 3. Runtime mount dispatch (`@nube/runtime`)

- [x] 3.1 Read `render_mode` in `mount()` and branch the mount strategy (default → current inline path).
- [x] 3.2 Add shared positioning CSS keyed by host class (`nw-mode-sticky`, `nw-mode-floating`) injected into the shadow root; expose top/bottom + corner positioning.
- [x] 3.3 `sticky`/`floating`: attach the host to `document.body` (not the slot); keep the IntersectionObserver `block_viewed`.
- [x] 3.4 `overlay`: generalize content-modal's portal into a reusable runtime helper (`createOverlayPortal`) — trigger inline at the anchor, scrim+dialog portaled to body with theme vars re-applied, close on scrim/Esc.
- [x] 3.5 Multiple sticky bars per edge: highest `priority` wins, others demote to inline + `console.warn`.
- [x] 3.6 Wrap mount in try/catch per mode: skip + warn, never throw into the page.

## 4. Migrate existing widgets

- [x] 4.1 Smart Nudge → `floating`: remove its `:host{position:fixed}` self-positioning; rely on the runtime wrapper (keep reveal/trigger logic).
- [x] 4.2 content-modal → `overlay`: move overlay/scrim creation to the runtime helper; the render fn only builds trigger + dialog content.
- [x] 4.3 Confirm bundle/trust/lead-capture still render identically as `inline`.
- [x] 4.4 Rebuild the runtime bundle; confirm size stays light (~no significant regression).

## 5. Resolver + dashboard editor

- [x] 5.1 Runtime-config resolver: pass `render_mode` through to `RenderableBlock`; treat `global` placements as matching every page.
- [x] 5.2 Placement editor: add a render-mode picker (inline | sticky | floating | overlay), persisted via the placement upsert.
- [x] 5.3 Gate the anchor/slot picker: hidden / "no aplica" for `sticky` & `floating`; shown for `inline` & `overlay` (positions the trigger).
- [x] 5.4 Surface `global` as a selectable location where placements are created.

## 6. Verify

- [x] 6.1 Typecheck all packages + `next build` clean.
- [x] 6.2 Storefront harness: mount one block in each mode (inline/sticky/floating/overlay) and confirm positioning + theme tokens; screenshot each.
- [x] 6.3 Backward-compat check: an existing `inline` placement renders unchanged after migration.
- [x] 6.4 Update `docs/wagy_blocks.md` Etapa A status to reflect what shipped; note overlay a11y (focus trap/scroll-lock) as a follow-up.
