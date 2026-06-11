# smart-nudge

## ADDED Requirements

### Requirement: Smart Nudge block definition
The catalog SHALL include a `smart-nudge` block: a configurable offer (headline, message, CTA,
optional coupon code, optional contact capture) that is hidden by default and revealed by display
rules. It MUST be created, configured, placed, and activated through the existing block-instance flow.

#### Scenario: Available in catalog
- **WHEN** the catalog is requested
- **THEN** it includes `smart-nudge` with its config schema, presets, and editor field descriptors

#### Scenario: Configured like any block
- **WHEN** a merchant creates a `smart-nudge` instance from a preset and sets it active with a PDP placement
- **THEN** it is delivered in runtime config for matching pages like other blocks

### Requirement: Declarative display rules
A Smart Nudge instance SHALL carry `displayRules` with one or more client-side triggers
(`immediate`, `exit_intent`, `scroll_depth`, `idle`, `session_views`), a `match` of `any`/`all`, and
a `frequency` of `session`/`always`. Invalid rules MUST be rejected by the config schema.

#### Scenario: Reject invalid trigger
- **WHEN** a nudge config sets `scroll_depth` with a percent outside 1–100 (or an unknown trigger kind)
- **THEN** the update is rejected with a validation error

### Requirement: Offer and contact capture
The nudge SHALL support an offer of kind `none`, `coupon` (revealing a configured `couponCode`), or
`free_shipping`, and an optional contact capture (`email` or `whatsapp`). Submitting contact MUST emit
`block_submitted`; clicking the CTA MUST emit `block_clicked`.

#### Scenario: Coupon reveal
- **WHEN** a nudge with offer kind `coupon` is revealed and the visitor clicks the CTA
- **THEN** the configured coupon code is shown and a `block_clicked` event is emitted

#### Scenario: Contact capture drives recipes
- **WHEN** a nudge captures an email and the visitor submits
- **THEN** a `block_submitted` event is emitted (eligible to trigger the `left-contact` recipe)

Note: dynamic per-visitor coupon issuance is out of scope here and handled in Etapa E.
