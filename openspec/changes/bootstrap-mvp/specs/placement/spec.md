# placement

## ADDED Requirements

### Requirement: Placement locations
A block instance SHALL be placeable on `pdp` and/or `cart`. Each placement MUST be independently
enabled/disabled and ordered by priority when multiple blocks target the same location.

#### Scenario: Render on PDP only
- **WHEN** an instance has an enabled `pdp` placement and no `cart` placement
- **THEN** runtime config includes it for PDP requests and excludes it for cart requests

### Requirement: Targeting rules
Placements SHALL support targeting rules by product, category, and tag, combined with `all`/`any`
matching. When rules are empty the placement MUST apply to all pages of its location.

#### Scenario: Product-scoped placement
- **WHEN** a placement targets specific product ids and the current PDP product matches
- **THEN** the block is included for that product and excluded for non-matching products

#### Scenario: Category/tag rule
- **WHEN** a placement targets a category or tag and the current page context matches the rule
- **THEN** the block is included
