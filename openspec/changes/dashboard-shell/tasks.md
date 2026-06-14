# Tasks — Dashboard shell

## 1. Primitives

- [x] 1.1 Add `components/ui/breadcrumb.tsx` (shadcn breadcrumb primitive).
- [x] 1.2 Add a `use-sidebar`/collapse hook or local state with `localStorage` persistence.

## 2. Shell components (`components/layout/`)

- [x] 2.1 `app-sidebar.tsx`: brand, nav with active-state (via `usePathname`), collapse-to-icon-rail, and the current-store card (move `StoreCard` here).
- [x] 2.2 `app-header.tsx`: sidebar toggle + route-derived breadcrumbs (label map + title-case fallback).
- [x] 2.3 `app-shell.tsx` (client): composes sidebar + header + padded `<main>`; renders children **bare** for the editor route (`/blocks/<id>`, excluding `/blocks/new`).

## 3. Wire layout + pages

- [x] 3.1 Refactor `(app)/layout.tsx` to a server wrapper: load `getStoreInfo`, render `<AppShell store={…}>{children}</AppShell>`.
- [x] 3.2 Trim redundant outer padding/headers from the list/new/automations/usage pages so the shell owns spacing; keep page max-widths.
- [x] 3.3 Confirm the editor (`/blocks/[id]`) renders full-screen (focus mode) with its own chrome.

## 4. Verify

- [x] 4.1 Typecheck + `next build` clean.
- [x] 4.2 In the app: sidebar collapses and persists; active nav highlights; breadcrumbs reflect the route; editor is full-screen; other pages (incl. /blocks/new) are inside the shell. Screenshot each state.
- [x] 4.3 Mobile width: sidebar is reachable via toggle and doesn't break layout.
