# dashboard

## ADDED Requirements

### Requirement: Collapsible sidebar shell
The dashboard SHALL present its pages inside a shell with a collapsible sidebar (expanded ↔ icon
rail) whose state persists across navigation and reload. The sidebar MUST show the brand, the primary
navigation with the current route highlighted, and the current-store identity card.

#### Scenario: Collapse persists
- **WHEN** the merchant collapses the sidebar and navigates to another page or reloads
- **THEN** the sidebar stays collapsed

#### Scenario: Active route highlighted
- **WHEN** the merchant is on a section (e.g. Widgets)
- **THEN** that nav item is visually marked active

### Requirement: Top header with breadcrumbs
Each shell page SHALL render a top header containing a sidebar toggle and breadcrumbs derived from the
current route.

#### Scenario: Breadcrumbs reflect the route
- **WHEN** the merchant is on the widgets list
- **THEN** the header breadcrumb shows the section name ("Widgets")

### Requirement: Editor is a full-screen focus view
The widget editor (`/blocks/<id>`) SHALL render full-screen with its own chrome, outside the
sidebar/header shell, so its full-height layout is preserved. Non-editor pages (including
`/blocks/new`) render inside the shell.

#### Scenario: Editor bypasses the shell
- **WHEN** the merchant opens a widget editor
- **THEN** the page is full-screen with its own header and no sidebar/breadcrumb shell

#### Scenario: New-widget page uses the shell
- **WHEN** the merchant opens `/blocks/new`
- **THEN** it renders inside the shell (sidebar + header), not in focus mode
