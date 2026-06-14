# block-instances

## ADDED Requirements

### Requirement: Per-element style overrides on an instance
A block instance SHALL store sparse per-element style overrides as `element_styles` (a map of atom id →
`StyleProps`). The field MUST be optional (default none), persisted with the instance, and exposed to
the runtime alongside the instance theme and config.

#### Scenario: Persist and read back overrides
- **WHEN** an instance is saved with an `element_styles` entry for one atom
- **THEN** reads and the runtime config return that override

#### Scenario: Absent overrides
- **WHEN** an instance has no `element_styles`
- **THEN** it is treated as having no per-element overrides (default styling)
