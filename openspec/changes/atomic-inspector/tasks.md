# Tasks — Atomic inspector (3b)

## 1. Declare editable atoms (`@nube/blocks`)

- [x] 1.1 Add `EditableElement` (`{ id, label }`) + optional `editableElements` to `BlockDefinition` & `CatalogEntry`; include it in `toCatalogEntry`.
- [x] 1.2 Declare `editableElements` for `trust-benefits` (`title`) and `bundle-cross-sell` (`title`, `discount`, `cta`).

## 2. Inspector UI (dashboard)

- [x] 2.1 `ElementStyleControls`: controls for `StyleProps` — text align (buttons), font family/size/weight (selects), text color + background (role chips + hex + inherit/transparent).
- [x] 2.2 `ElementInspector`: list editable elements, select one, render `ElementStyleControls` for `element_styles[id]`, with a reset-element action.

## 3. Editor wiring (`block-editor.tsx`)

- [x] 3.1 Add `elementStyles` to `EditorInstance` + load it in `[id]/page.tsx`; add `elementStyles`/`selectedAtomId` state; include in dirty/snapshot; persist `element_styles` on save + publish.
- [x] 3.2 Controlled tabs; add an "Elementos" tab when `catalog.editableElements?.length`.
- [x] 3.3 Use live `RuntimePreview` for widgets with editable atoms (in addition to content-modal/style-reel); pass `elementStyles`, `selectedAtomId`, `onSelectElement` (selects + switches to Elementos tab).

## 4. Live preview plumbing

- [x] 4.1 `runtime-preview.tsx`: accept `elementStyles`/`selectedAtomId`/`onSelectElement`; include `element_styles` (+ `render_mode`) in the primary renderable + message; handle `nw-atom-selected`; send `selectedAtomId`.
- [x] 4.2 `preview-frame.js`: map `element_styles`/`render_mode` into renderable; on click resolve `[data-nw-atom]` via `composedPath` → postMessage `nw-atom-selected`; outline the selected atom.

## 5. Verify

- [x] 5.1 Typecheck + `next build` clean; rebuild runtime bundle.
- [x] 5.2 In the editor (trust-benefits/bundle): select via list and via click-in-preview; change align/color/background; preview updates live; save persists; reload shows override; reset clears. Screenshot.
- [x] 5.3 Backward-compat: a non-migrated widget (e.g. lead-capture) shows the existing editor with no Elementos tab.
