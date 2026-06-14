# storefront-runtime

## ADDED Requirements

### Requirement: Mount dispatch by render mode
The runtime SHALL select its mount strategy from each block's `render_mode`: `inline` mounts at the
resolved anchor in flow; `sticky` and `floating` build a fixed/sticky wrapper attached to
`document.body`; `overlay` mounts the trigger inline and a themed portal (scrim + dialog). Positioning
logic MUST live in the runtime, shared across blocks — block render templates MUST NOT set their own
fixed positioning.

#### Scenario: Inline path unchanged
- **WHEN** the runtime mounts a block with `render_mode: inline` (or unset)
- **THEN** it uses the existing anchor resolution and inserts the block in flow

#### Scenario: Fixed mode mounts on body
- **WHEN** the runtime mounts a block with `render_mode: sticky` or `floating`
- **THEN** the block's host is positioned fixed/sticky and attached to `document.body`, ignoring the anchor for visual position

#### Scenario: Overlay mounts trigger plus portal
- **WHEN** the runtime mounts a block with `render_mode: overlay`
- **THEN** the trigger renders inline at the anchor and the dialog renders in a themed portal that inherits the block's `--nw-*` variables

### Requirement: Shared positioning preserves theme and isolation
Mode wrappers MUST keep each block inside its own Shadow DOM and preserve theme-token inheritance
(`--nw-*`). The runtime bundle MUST remain lightweight after adding mode support.

#### Scenario: Theme tokens still apply in fixed and overlay modes
- **WHEN** a block renders in `floating` or `overlay` mode with a custom theme
- **THEN** its colors, radius, and spacing reflect the block's theme tokens
