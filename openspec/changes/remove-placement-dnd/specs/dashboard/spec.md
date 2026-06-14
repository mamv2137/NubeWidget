# dashboard

## ADDED Requirements

### Requirement: Placement position and order use explicit controls (no drag-and-drop)
The preview editor SHALL let merchants set a block's position by clicking a position zone, and reorder
blocks via explicit up/down controls. The editor MUST NOT rely on drag-and-drop for any placement
action.

#### Scenario: Change position by click
- **WHEN** the merchant clicks a position zone in the preview
- **THEN** the block's placement anchor is updated to that zone and persisted

#### Scenario: Reorder with up/down controls
- **WHEN** the merchant clicks the up or down control on a block in the order list
- **THEN** the block moves one step in that direction and the new priority order is persisted

#### Scenario: No drag affordance
- **WHEN** the merchant views the preview editor
- **THEN** no element is draggable and there are no drop targets
