# storefront-runtime

## ADDED Requirements

### Requirement: Migrated widgets render via atoms with per-element overrides
The `trust-benefits` and `bundle-cross-sell` widgets SHALL be composed from the atom library. Each
rendered atom MUST carry a stable atom id and apply the instance's `element_styles[atomId]` override (if
any) on top of its default style. With no overrides, the rendered output MUST match the pre-migration
appearance.

#### Scenario: Default appearance unchanged
- **WHEN** an instance has no `element_styles`
- **THEN** the widget renders the same as before the atom migration

#### Scenario: Per-element override applied
- **WHEN** an instance sets `element_styles` for one atom (e.g. center the title, or red CTA)
- **THEN** only that atom reflects the override and the rest are unaffected

#### Scenario: Atom default tracks the cascade
- **WHEN** no override exists for the CTA atom
- **THEN** its background resolves to the widget's `accent` role from the token cascade
