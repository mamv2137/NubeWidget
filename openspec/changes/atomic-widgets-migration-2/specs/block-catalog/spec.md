# block-catalog

## ADDED Requirements

### Requirement: lead-capture and content-modal declare editable atoms
The `lead-capture` and `content-modal` block definitions SHALL declare `editableElements` whose ids
match the atoms their renderers emit, so the editor exposes the element inspector for them.

#### Scenario: Editable elements exposed
- **WHEN** the dashboard reads the lead-capture or content-modal catalog entry
- **THEN** it includes `editableElements` for the widget's styleable atoms
