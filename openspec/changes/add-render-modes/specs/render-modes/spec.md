# render-modes

## ADDED Requirements

### Requirement: Render mode selection
A placement SHALL carry a `render_mode` of `inline`, `sticky`, `floating`, or `overlay`, defaulting
to `inline`. The mode determines how the runtime presents the block and is independent of the block's
content (a block definition MUST NOT hardcode its own positioning).

#### Scenario: Default is inline
- **WHEN** a placement has no explicit `render_mode`
- **THEN** the block is treated as `inline` and mounts exactly as it does today

#### Scenario: Mode travels to the runtime
- **WHEN** runtime config is resolved for a placement with `render_mode: floating`
- **THEN** the `RenderableBlock` includes `render_mode: "floating"`

### Requirement: Inline mode defers positioning to the anchor/slot
In `inline` mode the runtime SHALL mount the block at its resolved anchor (NubeSDK slot or legacy
hook) in document flow, unchanged from current behavior.

#### Scenario: Inline mounts at the slot
- **WHEN** an `inline` placement has anchor `[data-nubesdk-slot='after_product_description']`
- **THEN** the block is appended inside that slot, in flow

### Requirement: Fixed modes attach to the document body
In `sticky` and `floating` modes the runtime SHALL position the block via fixed/sticky positioning
and attach it to `document.body`, NOT to the slot, so it is unaffected by transformed theme
ancestors. The anchor/slot SHALL be ignored for visual position in these modes.

#### Scenario: Floating widget pins to a corner
- **WHEN** a placement uses `render_mode: floating`
- **THEN** the block renders in a fixed corner container attached to `document.body`, regardless of the anchor

#### Scenario: Sticky bar pins to an edge
- **WHEN** a placement uses `render_mode: sticky`
- **THEN** the block renders as a pinned full-width bar attached to `document.body`

### Requirement: Overlay mode renders an inline trigger and a themed portal
In `overlay` mode the runtime SHALL render the block's trigger inline at the slot and present the
block's content in a portal (scrim + centered dialog) that inherits the block's theme CSS variables
(`--nw-*`). The portal MUST be dismissible via the scrim and the Escape key.

#### Scenario: Trigger opens a themed modal
- **WHEN** a visitor clicks the trigger of an `overlay` placement
- **THEN** a centered dialog opens over a backdrop, styled with the block's theme tokens, and a `block_clicked` event is emitted

#### Scenario: Dismiss the overlay
- **WHEN** the overlay is open and the visitor clicks the scrim or presses Escape
- **THEN** the overlay closes

### Requirement: Render mode never breaks the page
Mounting in any mode MUST fail gracefully — if a fixed wrapper or portal cannot be created, the
runtime SHALL skip the block and log a warning rather than throw into the storefront.

#### Scenario: Degrade without throwing
- **WHEN** the runtime cannot mount a block in its requested mode
- **THEN** the block is skipped, a warning is logged, and the rest of the page is unaffected
