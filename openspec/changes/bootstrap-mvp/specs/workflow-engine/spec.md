# workflow-engine

## ADDED Requirements

### Requirement: Declarative recipe interpretation
The engine SHALL interpret declarative recipe specs of the form `{ trigger, conditions?, actions[] }`
without hardcoding per-recipe logic. A store enables a recipe by creating an `automation` that
references a recipe `key` and optional config.

#### Scenario: Recipe catalog available
- **WHEN** the recipe catalog is requested
- **THEN** it returns the MVP recipes (e.g. interacted-no-add, interacted-and-added, left-contact, viewed-n-times-no-convert, coupon-activated)

#### Scenario: Enable recipe
- **WHEN** a store enables a recipe for a block instance
- **THEN** an active `automation` is created referencing that recipe key

### Requirement: Trigger evaluation including delayed and aggregate
On each ingested event the engine SHALL evaluate active automations for the relevant store/block and
support immediate, delayed (within a time window), and aggregate (count over a window) triggers.

#### Scenario: Immediate match
- **WHEN** an event satisfies an automation's trigger and conditions immediately
- **THEN** an automation run is opened

#### Scenario: Delayed condition
- **WHEN** a recipe requires "interacted but no add-to-cart within 30 minutes"
- **THEN** the engine waits the window and runs only if no qualifying `assisted_add_to_cart` occurred

#### Scenario: Aggregate condition
- **WHEN** a recipe requires "viewed N times without converting"
- **THEN** the engine triggers only once the view count threshold is reached without a conversion

### Requirement: Automation runs are recorded
Each evaluation that matches SHALL create an `automation_run` with status, trigger reference, and
context, and MUST record each action result as an `action_execution`.

#### Scenario: Run history
- **WHEN** an automation runs
- **THEN** a run record and its per-action execution records are persisted and visible in history

### Requirement: Run metering
Each automation run SHALL increment the store's automation-run usage counter for the current period.

#### Scenario: Run counted
- **WHEN** an automation run starts
- **THEN** the automation-run usage counter increments
