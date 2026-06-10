# block-instances

## ADDED Requirements

### Requirement: Per-store block instances
The system SHALL let a store create, update, activate/deactivate, and delete block instances derived
from a catalog definition. Every instance MUST be scoped to its `store_id`.

#### Scenario: Create instance
- **WHEN** a store creates an instance of a definition from a preset
- **THEN** the instance is persisted with `status = inactive` until explicitly activated

#### Scenario: Tenant isolation
- **WHEN** a store requests instances
- **THEN** only instances belonging to that `store_id` are returned

### Requirement: Bounded visual and structural customization
The editor SHALL allow only customization permitted by the definition's config schema: colors,
typography, border radius, spacing, shadows, simple animations, and a limited set of structural
variants. Values outside the schema MUST be rejected so a merchant cannot break the block's purpose.

#### Scenario: Reject out-of-bounds value
- **WHEN** a configuration sets a value not allowed by the definition schema (e.g. an unsupported structural variant)
- **THEN** the update is rejected with a validation error and the instance is unchanged

#### Scenario: Theme tokens applied
- **WHEN** an instance defines theme tokens (colors, radius, spacing, shadow, typography)
- **THEN** the runtime renders the block using those tokens as CSS custom properties
