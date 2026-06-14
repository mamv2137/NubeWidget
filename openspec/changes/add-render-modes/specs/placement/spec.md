# placement

## MODIFIED Requirements

### Requirement: Placement locations
A block instance SHALL be placeable on `pdp`, `cart`, and/or `global` (site-wide). Each placement
MUST be independently enabled/disabled and ordered by priority when multiple blocks target the same
location. A `global` placement applies on every storefront page.

#### Scenario: Render on PDP only
- **WHEN** an instance has an enabled `pdp` placement and no `cart` placement
- **THEN** runtime config includes it for PDP requests and excludes it for cart requests

#### Scenario: Global placement applies everywhere
- **WHEN** an instance has an enabled `global` placement
- **THEN** runtime config includes it on PDP, cart, and other storefront pages

## ADDED Requirements

### Requirement: Placement render mode
A placement SHALL carry a `render_mode` (`inline` | `sticky` | `floating` | `overlay`) defaulting to
`inline`. The field is persisted with the placement and passed to the runtime alongside `anchor`.

#### Scenario: Default render mode is inline
- **WHEN** a placement is created without specifying `render_mode`
- **THEN** it is stored and resolved as `inline`

#### Scenario: Render mode persists per placement
- **WHEN** a placement is saved with `render_mode: overlay`
- **THEN** subsequent reads and runtime config return `render_mode: overlay`
