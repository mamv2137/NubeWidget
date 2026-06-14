# Design — Dashboard shell

## Context

`(app)/layout.tsx` renders a fixed `w-60` sidebar + `<main>`; each page brings its own
`mx-auto max-w-… p-8` and header. The editor (`/blocks/[id]`) uses a full-screen `h-dvh` flex with its
own top bar (back, name, publish, save, delete). We want a shadcn-admin-style shell (collapsible
sidebar + top header w/ breadcrumbs) without breaking the editor's full-height layout.

## Goals / Non-Goals

**Goals:** one reusable shell; collapsible sidebar w/ persisted state; route-derived breadcrumbs;
consistent content padding; editor stays full-screen; built on existing shadcn tokens.

**Non-Goals:** dark-mode toggle, ⌘K, data tables, account menu (later). No backend changes.

## Decisions

### D1 — Shell is a client component; layout stays a server wrapper
`(app)/layout.tsx` (server) loads `getStoreInfo` and renders `<AppShell store={…}>{children}</AppShell>`.
`AppShell` is a client component (needs `usePathname` for active nav, breadcrumbs, and collapse state).
This keeps the store fetch on the server and the interactive chrome on the client.

### D2 — Editor renders in focus mode (bare), decided by route
The editor needs full height and already has its own chrome; nesting it under the shell header would
double the chrome and fight `h-dvh`. `AppShell` detects the editor route — `/blocks/<id>` where the
segment is not a known page (`new`) — and renders `{children}` **bare** (no sidebar/header). All other
routes render the full shell.
*Alternative considered:* a separate route group for the editor — rejected: splitting `/blocks` and
`/blocks/[id]` across groups is more confusing than a one-line pathname check, and change 3 will rework
the editor anyway.

### D3 — Collapse state persisted client-side
Sidebar expanded/collapsed (icon rail) is stored in `localStorage` (+ a cookie-free default of
expanded) so it survives navigation/reload. Mobile: the sidebar collapses to an off-canvas toggle.

### D4 — Breadcrumbs derived from the pathname
A small map (`/blocks` → "Widgets", `/automations` → "Automatizaciones", `/usage` → "Uso & plan",
`/blocks/new` → "Nuevo widget") drives breadcrumbs; unknown segments fall back to a title-cased label.
No per-page wiring required for the common cases.

## Risks / Trade-offs

- **Editor detected by regex** → guard against `/blocks/new` and future non-id segments explicitly;
  add a unit-ish check in review. Mitigation: exact allowlist of non-editor `/blocks/*` segments.
- **Not the official shadcn `Sidebar` primitive** (built lean to avoid a network/registry dependency)
  → same look/behavior; can be swapped for the primitive later without changing pages.
- **Tailwind v4 semantic classes** → use `bg-card`/`text-muted-foreground` etc. (tokens already exist),
  not raw `var(--…)`, to match the design system and the linter.

## Migration Plan

1. Add `breadcrumb` primitive + `layout/*` components.
2. Refactor `(app)/layout.tsx` to the server-wrapper + `AppShell`.
3. Move pages into the shell; trim redundant outer padding; ensure editor renders bare.
4. Verify each route (list/new/automations/usage = shell; editor = focus) + collapse + breadcrumbs.

Rollback: revert the layout + remove `layout/*`; pages still render (they keep their own max-width).
