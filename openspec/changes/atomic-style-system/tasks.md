# Tasks — Atomic style system (3a)

## 1. Contract (`@nube/contracts`)

- [x] 1.1 Add `RoleRef` enum (`accent|accentText|text|bg|surface|muted|border`) and `ColorValue = HexColor | RoleRef`.
- [x] 1.2 Add bounded `StyleProps` (textAlign, fontFamily, fontSize scale, fontWeight, textColor, background) — all optional.
- [x] 1.3 Add `ElementStyles = Record<string, StyleProps>` and an optional `elementStyles` slot for instance config / runtime block.
- [x] 1.4 Add optional `storeTheme` (Partial ThemeTokens) to `RuntimeConfigResponse`/`RenderableBlock`.
- [x] 1.5 Resolver helpers: `resolveRootVars(layers)` (merge system→base→store→custom) and `styleToCss(StyleProps)` mapping (role-ref→`var(--nw-*)`, scales→values). Typecheck.

## 2. Database (`@nube/db`)

- [x] 2.1 Add nullable `stores.theme_tokens` jsonb (reserve the store-theme layer).
- [x] 2.2 Generate + apply migration; existing stores get null (inert).

## 3. Runtime atom library (`@nube/runtime`)

- [x] 3.1 `src/atoms/atom.ts`: core `atom(tag, {atomId, style, elementStyles})` → builds element, applies `styleToCss(merged)` inline, sets `data-nw-atom`.
- [x] 3.2 Atoms: `nwText`, `nwHeading`, `nwButton`, `nwImage`, `nwStack`, `nwBadge`, `nwDivider` composing the core.
- [x] 3.3 CSS mapping helpers (fontSize scale, fontFamily token → var, color role-ref → `var(--nw-*)`).

## 4. Wire root vars (store-theme layer)

- [x] 4.1 `smart-block.ts`: compute root `--nw-*` from `resolveRootVars({ base: theme, store: block.store_theme })` (store empty ⇒ unchanged).
- [x] 4.2 Dashboard runtime-config resolver: pass `storeTheme` (from `stores.theme_tokens`, null for now) into the response.

## 5. Verify

- [x] 5.1 Typecheck all packages + `next build` clean.
- [x] 5.2 Harness: mount atoms with role-ref colors + a per-element override; confirm role-refs track `--nw-*`, the override wins, and a simulated `storeTheme` flows into root vars. Screenshot.
- [x] 5.3 Backward-compat: existing widgets render identically (storeTheme null, atoms unused by them yet).
