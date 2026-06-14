# dashboard

## ADDED Requirements

### Requirement: Element inspector for per-element styling
For a widget that declares editable atoms, the editor SHALL provide an inspector that lists those
elements, lets the merchant select one, and edits its `StyleProps` (text alignment, font family/size/
weight, text color, background). Edits write to the instance's `element_styles` and are persisted on
save/publish. The merchant MUST be able to reset an element's overrides.

#### Scenario: Edit one element
- **WHEN** the merchant selects the title element and sets its color
- **THEN** the title's `element_styles` entry is updated and persisted on save

#### Scenario: Reset an element
- **WHEN** the merchant resets an element with overrides
- **THEN** that element's overrides are removed and it returns to the cascade defaults

### Requirement: Live, click-to-select preview
For widgets with editable atoms, the editor SHALL show a live preview rendered by the real runtime
(reflecting `element_styles` and the token cascade). Clicking an element in the preview SHALL select it
in the inspector and highlight it. Edits update the preview without a reload.

#### Scenario: Click selects an element
- **WHEN** the merchant clicks an editable element in the preview
- **THEN** that element becomes the selected element in the inspector

#### Scenario: Edit reflects live
- **WHEN** the merchant changes a selected element's style
- **THEN** the preview updates to show it without reloading

### Requirement: Backward compatibility for non-migrated widgets
Widgets that do not declare editable atoms SHALL keep the existing editor and preview unchanged (no
element inspector).

#### Scenario: Non-migrated widget unchanged
- **WHEN** the merchant edits a widget with no editable atoms
- **THEN** the editor shows the existing tabs/preview with no element inspector
