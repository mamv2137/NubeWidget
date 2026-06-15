# Migrate widgets to atoms (3c, slice 2)

## Why

Slice 1 migrated `trust-benefits` and `bundle-cross-sell` to atoms and the inspector (3b) made
per-element editing usable. This slice extends that to the remaining visible-in-preview widgets so they
too get the element inspector: `lead-capture` and `content-modal`.

`smart-nudge` is intentionally **out of scope**: it mounts hidden and reveals only on a client-side
intent trigger, so it isn't visible in the editor's live preview — wiring its inspector needs a
"force-reveal in preview" mechanism, handled separately.

## What Changes

- `lead-capture` runtime renderer rebuilt from the atom library (stable atom ids `title`, `description`,
  `cta`), reading `block.element_styles`; declares `editableElements`.
- `content-modal`: the shared overlay helper (`createOverlayPortal`) threads per-element overrides and
  tags its trigger (`trigger`) and modal title (`modalTitle`) as atoms; `content-modal` passes
  `element_styles` and declares `editableElements` (trigger + modal title).
- Default look preserved; `element_styles` empty ⇒ no visual change.

Non-goals: `smart-nudge` (needs preview reveal); per-item editing of repeated atoms; new editable props.

## Capabilities

### Modified Capabilities
- `storefront-runtime`: lead-capture and content-modal render via atoms and apply per-element overrides (content-modal via the shared overlay helper).
- `block-catalog`: lead-capture and content-modal declare `editableElements`.

## Impact

- `@nube/runtime`: rewrite `render/lead-capture.ts` with atoms; `render/overlay.ts` accepts `overrides` and atomizes trigger + title; `render/content-modal.ts` passes `element_styles`.
- `@nube/blocks`: `editableElements` on the `lead-capture` and `content-modal` definitions.
- Backward compatible: no overrides ⇒ identical rendering; `smart-nudge` unchanged (no inspector yet).
