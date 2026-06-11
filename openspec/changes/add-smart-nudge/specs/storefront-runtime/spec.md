# storefront-runtime

## ADDED Requirements

### Requirement: Client-side display triggers
The runtime SHALL evaluate a block's `displayRules` on the storefront and reveal the block only when
the rules match. Supported triggers MUST include `immediate`, `exit_intent`, `scroll_depth`, `idle`,
and `session_views`, combined via `any`/`all`. Blocks with display rules MUST mount hidden and become
visible only on match.

#### Scenario: Reveal on scroll depth
- **WHEN** a nudge has `scroll_depth: 60%` and the visitor scrolls past 60% of the page
- **THEN** the nudge is revealed and a single `block_viewed` event is emitted

#### Scenario: Hidden until matched
- **WHEN** a nudge's triggers have not matched yet
- **THEN** the nudge is not visible and no `block_viewed` event is emitted

### Requirement: One reveal per session with frequency cap
When `frequency` is `session`, the runtime SHALL reveal a given nudge at most once per browser
session, persisting a dismissal/shown flag so it does not reappear after being dismissed or converted.

#### Scenario: Not shown twice in a session
- **WHEN** a nudge was revealed and dismissed earlier in the same session
- **THEN** navigating to another matching page does not reveal it again

### Requirement: Graceful, non-blocking evaluation
Trigger evaluation MUST never block the page or throw into the storefront. Unsupported environments
(e.g. no mouseleave for exit intent on mobile) MUST degrade gracefully without errors.

#### Scenario: Mobile without exit intent
- **WHEN** the visitor is on a device without `exit_intent` support and the nudge also has a `scroll_depth` trigger with `match: any`
- **THEN** the scroll trigger still works and no error is thrown
