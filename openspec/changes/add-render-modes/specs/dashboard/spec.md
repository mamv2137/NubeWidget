# dashboard

## ADDED Requirements

### Requirement: Render-mode picker in the placement editor
The placement editor SHALL let the merchant choose a placement's `render_mode` (`inline` | `sticky`
| `floating` | `overlay`), defaulting to `inline`. The control MUST persist the choice via the
placement upsert API.

#### Scenario: Choose a render mode
- **WHEN** the merchant selects "Overlay" for a placement and saves
- **THEN** the placement is stored with `render_mode: overlay`

### Requirement: Anchor picker adapts to the render mode
The editor SHALL show the slot/anchor picker only when it affects positioning: for `inline` (where
the slot decides position) and for `overlay` (where the slot positions the trigger). For `sticky` and
`floating` the anchor picker SHALL be hidden or marked as not applicable.

#### Scenario: Anchor hidden for floating
- **WHEN** the merchant sets `render_mode` to `floating`
- **THEN** the slot/anchor picker is hidden or shown as "no aplica"

#### Scenario: Anchor shown for inline and overlay
- **WHEN** the merchant sets `render_mode` to `inline` or `overlay`
- **THEN** the slot/anchor picker is available to position the block (or its trigger)
