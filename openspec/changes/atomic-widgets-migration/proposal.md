# Migrate widgets to atoms (3c, first slice)

## Why

Change 3a shipped the atomic foundation (atoms, 3-layer cascade, per-element `StyleProps`) but no
production widget uses it, so per-element editing isn't real yet. This change migrates the first
widgets onto the atom library and adds the per-element override storage, making "center this title /
make this button red" actually work — and giving the upcoming inspector (3b) concrete atoms to target.

Scope: the first **two** widgets — `trust-benefits` and `bundle-cross-sell` (simple, inline, good atom
coverage: heading/text/badge/button/stack). The other three (lead-capture, smart-nudge, content-modal)
migrate in a follow-up.

## What Changes

- New per-instance **`element_styles`** field (sparse `Record<atomId, StyleProps>`): contract field on
  `RenderableBlock` + `block_instances.element_styles` jsonb (nullable) + accepted by instance update +
  threaded through runtime config. Empty for existing instances ⇒ no visual change.
- **`trust-benefits`** and **`bundle-cross-sell`** runtime renderers rebuilt from the atom library, each
  atom given a **stable atom id** (e.g. `title`, `cta`, `discount`, `benefit-<i>-title`) and reading the
  instance's `element_styles` as overrides.
- Atoms get their default colors from brand **role refs** (e.g. CTA → `accent`) so they already track
  the cascade; per-element overrides win.

Non-goals: the inspector UI / element selection (3b); migrating the other 3 widgets (next slice); new
editable props beyond 3a's set.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `storefront-runtime`: trust-benefits and bundle-cross-sell render via atoms and apply per-element overrides.
- `block-instances`: an instance carries sparse per-element style overrides (`element_styles`).

## Impact

- `@nube/contracts`: `element_styles` on `RenderableBlock`, `UpdateBlockInstanceInput`, instance DTO.
- `@nube/db`: `block_instances.element_styles` jsonb (nullable) + migration.
- `@nube/runtime`: rewrite `render/trust-benefits.ts` and `render/bundle-cross-sell.ts` with atoms.
- `apps/dashboard`: runtime-config resolver includes `element_styles`; `updateInstance` persists it.
- Backward compatible: `element_styles` null ⇒ widgets render exactly as today (atom defaults == current styles).
