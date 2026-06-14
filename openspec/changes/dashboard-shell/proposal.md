# Dashboard shell (shadcn-admin style)

## Why

The dashboard layout is a flat sidebar + `<main>` with ad-hoc per-page padding/headers and no
breadcrumbs or way to tell where you are. As the app grows (more widgets, atomic editor, future
sections) we need a consistent, reusable shell. The target is the `satnaing/shadcn-admin` pattern: a
**collapsible sidebar** + a **top header with breadcrumbs**, built on shadcn tokens we already have.

Scope is intentionally just the **layout shell** (per product decision): no dark-mode toggle, command
palette, or data tables yet — those plug in later on top of this foundation.

## What Changes

- A reusable **app shell**: collapsible sidebar (expanded ↔ icon rail, state persisted) + a top header
  with a sidebar toggle and route-derived **breadcrumbs**, wrapping a consistent padded content area.
- Sidebar: brand, nav with active-state highlighting, and the existing "current store" card.
- The **widget editor** (`/blocks/[id]`) renders in **focus mode** — it keeps its own full-screen
  chrome and bypasses the shell header/padding (it is not a normal padded page).
- Existing pages (widgets list, new widget, automations, usage) move into the shell with consistent
  spacing and a page title/breadcrumb.
- No API/DB/runtime/contract changes — dashboard presentation only.

Non-goals (deferred): dark-mode switcher, ⌘K command palette, data tables, user/account menu.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard`: pages render inside a consistent collapsible-sidebar + top-header (breadcrumbs) shell; the widget editor is a full-screen focus view outside the shell.

## Impact

- `apps/dashboard/app/(app)/layout.tsx` — becomes a thin server wrapper that loads store info and renders the shell.
- New `apps/dashboard/src/components/layout/*` — `app-shell`, `app-sidebar`, header/breadcrumbs.
- New `apps/dashboard/src/components/ui/breadcrumb.tsx` (shadcn primitive).
- Light edits to existing pages to fit the shell (drop redundant outer padding, add page titles).
- Uses existing shadcn tokens in `globals.css`; no token/theme changes.
