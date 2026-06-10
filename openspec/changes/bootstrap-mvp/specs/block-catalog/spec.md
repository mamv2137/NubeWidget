# block-catalog

## ADDED Requirements

### Requirement: Registry-driven block definitions
The system SHALL expose Smart Block definitions from a single registry keyed by a stable `key`. Each
definition MUST declare: name, version, a Zod config schema, one or more presets, supported
placements, structural variants, and the events it emits. Adding a block MUST NOT require editing
unrelated modules.

#### Scenario: Catalog lists MVP blocks
- **WHEN** the catalog is requested
- **THEN** it returns at least `bundle-cross-sell`, `trust-benefits`, and `lead-capture` with their presets and config schemas

#### Scenario: Definition drives validation
- **WHEN** a block instance is created or updated
- **THEN** its configuration is validated against that definition's config schema and rejected if invalid

### Requirement: Presets
Each block definition SHALL provide at least one base preset that yields a complete, valid default
configuration.

#### Scenario: Create from preset
- **WHEN** a merchant creates an instance from a preset
- **THEN** the resulting instance is immediately valid and renderable without further edits
