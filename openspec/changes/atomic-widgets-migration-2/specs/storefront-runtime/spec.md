# storefront-runtime

## ADDED Requirements

### Requirement: lead-capture and content-modal render via atoms with overrides
The `lead-capture` and `content-modal` widgets SHALL be composed from atoms with stable atom ids and
apply the instance's `element_styles`. For `content-modal`, the shared overlay helper MUST atomize the
trigger and modal title so they are individually styleable. With no overrides, both MUST match their
pre-migration appearance.

#### Scenario: Default appearance unchanged
- **WHEN** an instance of lead-capture or content-modal has no `element_styles`
- **THEN** it renders the same as before the migration

#### Scenario: Override the trigger
- **WHEN** a content-modal instance overrides its `trigger` atom's background
- **THEN** the inline trigger reflects the override and the rest is unaffected

#### Scenario: Override a lead-capture element
- **WHEN** a lead-capture instance overrides its `title` color
- **THEN** only the title changes
