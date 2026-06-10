# billing-plans

## ADDED Requirements

### Requirement: Plans with limits
The system SHALL define subscription plans, each with limits for max block instances, max
automations, and monthly actionable events. Every store MUST be associated with a plan.

#### Scenario: Default plan on install
- **WHEN** a store is provisioned at install
- **THEN** it is assigned a default plan with defined limits

### Requirement: Usage metering and enforcement
The system SHALL meter usage per store per period and enforce limits. Creating resources beyond a
limit MUST be blocked; exceeding the monthly actionable-event limit MUST be handled deterministically
(soft-cap with a surfaced warning) rather than silently dropping data.

#### Scenario: Block creation over limit
- **WHEN** a store at its block limit tries to create another instance
- **THEN** creation is blocked with a clear limit error

#### Scenario: Actionable-event soft cap
- **WHEN** a store exceeds its monthly actionable-event limit
- **THEN** events are still recorded but the store is flagged over-limit and a warning is surfaced
