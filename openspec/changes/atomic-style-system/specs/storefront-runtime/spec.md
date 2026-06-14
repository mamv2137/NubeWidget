# storefront-runtime

## ADDED Requirements

### Requirement: Reusable atom library
The runtime SHALL provide a reusable set of style-driven atoms (text, heading, button, image, stack,
badge, divider). Each atom accepts `StyleProps` and a stable atom id, maps the props to CSS, resolves
color role-references to the corresponding `--nw-*` variable, and tags itself with its atom id so
overrides can target it.

#### Scenario: Atom maps style props to CSS
- **WHEN** a text atom is given `textAlign: center` and `textColor: muted`
- **THEN** it renders centered with color `var(--nw-muted)`

### Requirement: Render applies resolved tokens and element overrides
When mounting a block, the runtime SHALL set the resolved root role tokens as `--nw-*` variables
(including the store-theme layer when present) and apply each atom's per-element overrides as inline
styles.

#### Scenario: Store theme flows into root vars
- **WHEN** runtime config includes a store theme
- **THEN** the widget root `--nw-*` variables reflect the merged cascade

#### Scenario: Element override applied inline
- **WHEN** an atom has an element override
- **THEN** the override is applied as an inline style on that atom, beating the root variable
