# Atomic inspector (element-aware editor + live preview)

## Why

3a/3c shipped atoms + per-element overrides (`element_styles`), but there's no UI to edit them — the
merchant can't actually style an individual element yet. This change adds the **element-aware inspector**
(the editor UX decided for this overhaul): a live preview of the real widget where the merchant clicks
an element to select it, and a side panel to edit that element's style (alignment, typography, color,
background). It makes per-element editing usable end-to-end.

Scope: the inspector for widgets that declare editable atoms (the migrated `trust-benefits` and
`bundle-cross-sell`). Other widgets keep the current editor until they're migrated.

## What Changes

- Block definitions declare **`editableElements`** (`{ id, label }[]`) — the atoms a merchant can style;
  added to `trust-benefits` and `bundle-cross-sell`, surfaced via the catalog.
- A new **"Elementos"** section in the editor: lists the editable elements, lets the merchant select one,
  and edits its `StyleProps` (text align, font family/size/weight, text color, background) — writing to
  the instance's `element_styles`. A "restablecer" clears an element's overrides.
- **Live preview** of the real runtime for these widgets (replacing the static approximation) so
  element overrides + the token cascade render live. **Click an element in the preview → it's selected**
  in the inspector (and highlighted); the inspector also lists elements for keyboard/no-mouse use.
- The editor persists `element_styles` (save + publish); preview updates live as you edit.

Non-goals: migrating the other 3 widgets (separate slice); per-item editing of repeated atoms
(benefit/product rows) — only the declared singular atoms for now; spacing/border/animation per element.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard`: the widget editor gains an element inspector and a live, click-to-select preview for widgets that declare editable atoms.
- `block-catalog`: a block definition declares its `editableElements`.

## Impact

- `@nube/blocks`: `EditableElement` type + `editableElements` on `BlockDefinition`/`CatalogEntry`/catalog; declared for the two migrated widgets.
- `apps/dashboard`: new `ElementInspector` + `ElementStyleControls`; `block-editor` manages `elementStyles` + `selectedAtomId`, persists `element_styles`, uses live preview for migrated widgets; `runtime-preview` threads `element_styles`/selection; `preview-frame.js` renders overrides, emits click-select, highlights selection.
- Backward compatible: widgets without `editableElements` keep the current editor + preview.
