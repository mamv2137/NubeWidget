# actions

## ADDED Requirements

### Requirement: Pluggable action registry
Actions SHALL be provided through a registry where each action declares a `type`, an input Zod
schema, and an `execute` handler. The workflow engine MUST execute actions only through this
registry. Adding an action MUST NOT require editing the engine.

#### Scenario: Unknown action type
- **WHEN** an automation references an action `type` not in the registry
- **THEN** the run fails that action with a clear error and records the failure

### Requirement: MVP action set
The registry SHALL include: `webhook_out` (outbound HTTP), `email`, `whatsapp_link` (generate a
`wa.me` link with a prefilled message), `activate_coupon` (activate a coupon/rule via Tiendanube),
and `toggle_block` (show/hide another block instance).

#### Scenario: Webhook action
- **WHEN** a run executes `webhook_out` with a configured URL and payload
- **THEN** the system performs the request and records the response status as an `action_execution`

#### Scenario: Coupon action without scope
- **WHEN** `activate_coupon` runs but the store lacks the required Tiendanube scope
- **THEN** the action fails with a clear, surfaced error rather than silently

#### Scenario: Toggle block
- **WHEN** `toggle_block` runs targeting another instance
- **THEN** that instance's visibility state changes for subsequent runtime config responses
