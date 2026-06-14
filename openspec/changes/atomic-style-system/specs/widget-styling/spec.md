# widget-styling

## ADDED Requirements

### Requirement: Bounded per-element style props
The system SHALL define a bounded `StyleProps` contract for editable visual properties: text alignment,
typography (family, size scale, weight), text color, and background. Colors MUST be either a literal hex
or a role reference (`accent`, `accentText`, `text`, `bg`, `surface`, `muted`, `border`). Values outside
the bounded sets MUST be rejected by validation.

#### Scenario: Role-reference color
- **WHEN** an element's background is set to the role `accent`
- **THEN** it resolves to the widget's accent token (tracking the cascade), not a fixed color

#### Scenario: Literal color
- **WHEN** an element's text color is set to a hex value
- **THEN** that exact color is applied to the element

### Requirement: Three-layer token cascade
Root role tokens SHALL resolve by precedence (lowest→highest): system default, widget base (preset),
store theme (brand), widget custom (user). The resolved tokens are exposed to widgets as `--nw-*` CSS
variables on the widget root.

#### Scenario: Store theme overrides widget base
- **WHEN** the store theme provides a brand `accent` and the widget custom layer does not override it
- **THEN** the widget's accent resolves to the store brand value (not the widget base)

#### Scenario: Widget custom overrides store theme
- **WHEN** the user sets a widget-level accent
- **THEN** it wins over both the store theme and the widget base

#### Scenario: Empty store theme is inert
- **WHEN** no store theme is present
- **THEN** resolution equals widget base overlaid by widget custom (current behavior; no change)

### Requirement: Per-element overrides win over the cascade
An element-level override (keyed by a stable atom id) SHALL take precedence over all token layers for
that element and property. Overrides are stored sparsely (only changed props).

#### Scenario: One element overridden
- **WHEN** the widget accent is blue and one button has an element override of red background
- **THEN** that button renders red and all other accent-using elements stay blue

#### Scenario: Sparse override leaves other props inherited
- **WHEN** an element overrides only its text alignment
- **THEN** its color/typography still come from the cascade
