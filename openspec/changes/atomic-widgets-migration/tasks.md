# Tasks — Migrate widgets to atoms (3c, first slice)

## 1. element_styles plumbing

- [x] 1.1 Add `element_styles?: ElementStyles` to `RenderableBlock` (`@nube/contracts/runtime`) and to `UpdateBlockInstanceInput` / the instance DTO.
- [x] 1.2 DB: add nullable `block_instances.element_styles` jsonb; generate + apply migration.
- [x] 1.3 `blocks-service`: `updateInstance` persists `element_styles`; runtime-config resolver includes it on each `RenderableBlock`.

## 2. Migrate trust-benefits

- [x] 2.1 Rewrite `render/trust-benefits.ts` with atoms (`nwHeading` title, `nwStack`, per-benefit `nwHeading`/`nwText`), stable atom ids (`title`, `benefit-<i>-title`, `benefit-<i>-text`), reading `block.element_styles` as overrides.
- [x] 2.2 Keep the icon + grid/row variants + `block_clicked` behavior; confirm default look matches.

## 3. Migrate bundle-cross-sell

- [x] 3.1 Rewrite `render/bundle-cross-sell.ts` with atoms (`nwHeading` `title`, `nwBadge` `discount`, product `nwText` rows, `nwButton` `cta`), CTA default role = accent.
- [x] 3.2 Keep `block_clicked` (+ product ids) behavior; confirm default look matches.

## 4. Verify

- [x] 4.1 Typecheck all packages + `next build` clean; rebuild runtime bundle.
- [x] 4.2 Harness: render both widgets with no overrides (matches current) and with one `element_styles` override each (e.g. center title, red CTA) — confirm only the targeted atom changes. Screenshot.
- [x] 4.3 Backward-compat: existing instances (no element_styles) render unchanged.
