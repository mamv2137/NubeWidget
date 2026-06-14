# Atomic style system (3-layer tokens + per-element overrides)

## Why

Each widget renderer hand-builds its DOM and bakes in its own styling. There's no reuse across
widgets and no way for a merchant to tweak an individual element (e.g. center *this* button's label or
make *this* CTA red). We want widgets composed from reusable **atoms**, each element editable, with a
clear **3-layer token cascade** so widgets adopt the store's brand by default yet stay individually
overridable.

This is **change 3a** — the foundation (atoms + contract + resolver). The element-aware inspector
(3b) and migrating the 5 widgets onto atoms (3c) build on it.

## What Changes

- A bounded **`StyleProps`** contract (per-element editable visual props): text alignment, typography
  (family/size/weight), text color, background. Colors are either a literal hex or a **role reference**
  (`accent`, `text`, `bg`, `surface`, `muted`, `accentText`, `border`).
- A **3-layer token cascade** resolver. Root role tokens resolve (lowest→highest):
  system default → **widget base** (preset) → **store theme** (brand) → **widget custom** (user). The
  result is emitted as `--nw-*` CSS variables on the widget root. **Per-element overrides** (keyed by a
  stable atom id) are applied as inline styles and win over everything.
- **Store-theme layer reserved**: a nullable `stores.theme_tokens` (Partial theme) + plumbing through
  runtime config. Empty today (no behavior change); the future store-theme analyzer fills it.
- An **atom library** in `@nube/runtime` (`text`, `heading`, `button`, `image`, `stack`, `badge`,
  `divider`) — DOM factories that take `StyleProps` + a stable `atomId`, map props to CSS, and resolve
  color role-refs to `var(--nw-*)`.
- Per-element overrides stored sparsely in instance config (`elementStyles: Record<atomId, StyleProps>`),
  jsonb — no migration for instances.

Non-goals (later): the inspector UI / element selection (3b); migrating existing widgets to atoms (3c);
the store-theme analyzer itself (fills the reserved layer later).

## Capabilities

### New Capabilities
- `widget-styling`: the StyleProps contract, the 3-layer token cascade + resolver, and per-element overrides.

### Modified Capabilities
- `storefront-runtime`: provides a reusable atom library and applies resolved root vars + per-element overrides when rendering.

## Impact

- `@nube/contracts`: add `StyleProps`, `ColorValue`/`RoleRef`, `elementStyles`; add optional `storeTheme` to runtime config; resolver helpers.
- `@nube/db`: add nullable `stores.theme_tokens` jsonb (reserve store-theme layer) + migration.
- `@nube/runtime`: atom library (`src/atoms/*`), CSS mapping for StyleProps, root-var resolver merge incl. storeTheme.
- `apps/dashboard`: runtime-config resolver passes `storeTheme` through (null for now). No editor UI yet (3b).
- Backward compatible: storeTheme empty ⇒ root vars == today; widgets unchanged until migrated (3c).
