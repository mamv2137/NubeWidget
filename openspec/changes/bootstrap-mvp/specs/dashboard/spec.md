# dashboard

## ADDED Requirements

### Requirement: Block management
The dashboard SHALL list a store's block instances with their status and let the merchant create,
configure (bounded editor), activate/deactivate, and delete them. All views MUST be scoped to the
authenticated store.

#### Scenario: List and toggle
- **WHEN** a merchant opens the dashboard
- **THEN** they see their instances with active/inactive status and can toggle status

### Requirement: Bounded editor
The editor SHALL present only controls permitted by the block definition's config schema and persist
changes through validated API calls.

#### Scenario: Edit within bounds
- **WHEN** a merchant changes colors, typography, radius, spacing, shadow, animation, or an allowed structural variant
- **THEN** the change is validated and saved, and reflected in subsequent runtime config

### Requirement: Metrics and run history
The dashboard SHALL show basic metrics per block (from rollups) and a history of automation runs
with per-action outcomes.

#### Scenario: View metrics
- **WHEN** a merchant opens a block's metrics for a date range
- **THEN** view/click/submit/assisted-add counts for that range are displayed

#### Scenario: View run history
- **WHEN** a merchant opens automations
- **THEN** recent automation runs and their action outcomes are listed

### Requirement: Plan usage visibility
The dashboard SHALL show current plan usage against limits (blocks, automations, actionable events).

#### Scenario: Usage display
- **WHEN** a merchant opens usage
- **THEN** current period counts and the plan limits are shown
