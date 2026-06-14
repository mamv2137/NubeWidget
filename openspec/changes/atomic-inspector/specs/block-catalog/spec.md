# block-catalog

## ADDED Requirements

### Requirement: Block declares its editable atoms
A block definition SHALL be able to declare `editableElements` — a list of `{ id, label }` describing
the atoms a merchant can style per-element. The ids MUST match the `data-nw-atom` ids the runtime
renderer emits, and the catalog MUST expose `editableElements` to the dashboard.

#### Scenario: Catalog exposes editable elements
- **WHEN** the dashboard reads a migrated widget's catalog entry
- **THEN** it includes the widget's `editableElements`

#### Scenario: Ids match rendered atoms
- **WHEN** a declared editable element has id `cta`
- **THEN** the runtime renders an atom with `data-nw-atom="cta"` that the override targets
