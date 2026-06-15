# Tasks — Migrate widgets to atoms (3c, slice 2)

## 1. lead-capture

- [x] 1.1 Rewrite `render/lead-capture.ts` with atoms: `title` (nwHeading/atom), `description`, `cta`; keep form inputs + submit + success behavior; read `block.element_styles`.
- [x] 1.2 Declare `editableElements` on the `lead-capture` definition (`title`, `description`, `cta`).

## 2. content-modal

- [x] 2.1 `render/overlay.ts`: add `overrides?: ElementStyles` to `OverlayOptions`; atomize the trigger (`atomId: "trigger"`) and modal title (`atomId: "modalTitle"`) via `atom`, passing overrides.
- [x] 2.2 `render/content-modal.ts`: pass `overrides: block.element_styles` to `createOverlayPortal`.
- [x] 2.3 Declare `editableElements` on the `content-modal` definition (`trigger`, `modalTitle`).

## 3. Verify

- [x] 3.1 Typecheck + `next build` clean; rebuild runtime bundle.
- [x] 3.2 Editor: lead-capture and content-modal show the Elementos tab; override an element (e.g. lead-capture title color, content-modal trigger background) — live preview updates, scoped. Screenshot.
- [x] 3.3 Backward-compat: defaults unchanged; smart-nudge still has no Elementos tab.
