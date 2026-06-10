# storefront-runtime

## ADDED Requirements

### Requirement: Lightweight loader
The storefront loader SHALL be a standalone, React-free script that reads its `store` query param,
detects whether the current page is PDP or cart client-side, and requests runtime config for that
store and context. The loader MUST be small and load the main runtime bundle lazily only when there
are blocks to render.

#### Scenario: No blocks for context
- **WHEN** runtime config returns no blocks for the current store and page context
- **THEN** the loader does not fetch the main runtime bundle and renders nothing

### Requirement: Block rendering
The runtime SHALL render each configured block as an isolated component using the block's render
template (keyed by definition `key`) and apply the instance's theme tokens as CSS custom properties.

#### Scenario: Render configured block on PDP
- **WHEN** runtime config includes an active `bundle-cross-sell` instance for the current PDP product
- **THEN** the runtime mounts that block at its placement anchor with the configured theme and content

#### Scenario: Missing anchor degrades gracefully
- **WHEN** the placement anchor element is not found in the theme's DOM
- **THEN** the runtime logs and skips that block without throwing or breaking the page

### Requirement: Event emission
The runtime SHALL emit `block_viewed`, `block_clicked`, `block_submitted`, and
`assisted_add_to_cart` events to the ingestion endpoint, batched and sent via `sendBeacon`, each
carrying `event_id`, `store_id`, `block_instance_id`, `visitor_id`, `session_id`, `location`, and
optional `product_id`.

#### Scenario: View emitted once visible
- **WHEN** a rendered block becomes visible in the viewport
- **THEN** a `block_viewed` event is emitted exactly once per session for that instance
