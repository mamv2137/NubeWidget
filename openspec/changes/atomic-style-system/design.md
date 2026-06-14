# Design — Atomic style system

## Context

Widgets render via bespoke DOM in `@nube/runtime/src/render/*`. Styling is one layer: `ThemeTokens`
(role colors + radius/spacing/shadow/font/animation) applied as `--nw-*` vars on `.nw-root`
(`themeToVars`). There's no element-level editing and no store-brand layer. Product decision: atoms are
both internal reuse *and* the editable units; a 3-layer cascade (+ per-element overrides) drives
styling, with store-theme reserved for a future analyzer.

## Goals / Non-Goals

**Goals:** a bounded `StyleProps` contract; a 3-layer token resolver emitting `--nw-*` vars; per-element
overrides (alignment/typography/color/background) keyed by stable atom id; a reusable atom library;
backward compatibility (no visual change until widgets migrate).

**Non-Goals:** the inspector UI / element selection (3b); migrating the 5 widgets (3c); the analyzer
that fills store-theme; spacing/border/animation per-element (stay widget-level for now).

## Decisions

### D1 — Cascade resolves to CSS variables + inline overrides (lean, leverages CSS)
Root role tokens resolve via merge (later wins): `systemDefault → widgetBase → storeTheme → widgetCustom`
and are emitted as `--nw-*` vars on the widget root. Atoms reference roles via `var(--nw-<role>)`.
**Per-element overrides** are inline styles on the atom element → they naturally beat the vars (CSS
cascade), giving "this button red" for free. No custom precedence engine needed.

### D2 — Color values are hex or a role reference
`ColorValue = HexColor | RoleRef` where `RoleRef ∈ {accent, accentText, text, bg, surface, muted,
border}`. The atom resolves a role-ref to `var(--nw-<role>)` (so it tracks the cascade) and a hex to a
literal. This lets an element either pin a brand role (stays in sync with store/widget theme) or hard-set
a color.

### D3 — Atoms carry a stable `atomId`; overrides are sparse and keyed by it
Each atom a widget renders gets a stable id (e.g. `cta`, `title`, `row-0`). `elementStyles:
Record<atomId, StyleProps>` (sparse) lives in instance config jsonb. The atom applies
`elementStyles[atomId]` as inline styles. Stability of ids is the widget's responsibility (documented in
3c). Sparse storage keeps instances small and lets layer 1–3 changes flow to non-overridden props.

### D4 — Store-theme layer reserved, empty for now
Add nullable `stores.theme_tokens` (Partial ThemeTokens) and pass it as `storeTheme` in runtime config.
Resolver merges it between widgetBase and widgetCustom. Today it's null ⇒ merge == current behavior.
**Caveat:** existing instances store a *full* `theme` (base+custom conflated), so store-theme only shows
through for roles a future *sparse* custom layer leaves unset. Documented; acceptable since the analyzer
is future. The resolver signature already supports the clean split for when custom becomes sparse.

### D5 — Atom library shape
`@nube/runtime/src/atoms/`: a core `atom(tag, opts)` (applies StyleProps→CSS, sets `data-nw-atom`),
plus `nwText`, `nwHeading`, `nwButton`, `nwImage`, `nwStack`, `nwBadge`, `nwDivider`. StyleProps→CSS:
`textAlign→text-align`, `fontFamily→font-family` (token), `fontSize→font-size` (scale xs..2xl),
`fontWeight→font-weight`, `textColor→color`, `background→background` (role-ref→var, hex→literal).

## Risks / Trade-offs

- **Conflated legacy `theme` blunts store-theme** → mitigated: storeTheme empty now; clean split when
  custom becomes sparse (future). No regression today.
- **Atom-id stability** → if a widget changes its atom ids, overrides orphan. Mitigation: treat atom ids
  as part of the widget contract; orphans are ignored (no crash), surfaced in 3b.
- **Scope creep** → 3a ships only the contract+resolver+atoms (+ harness). Widgets keep their current
  renderers until 3c, so nothing visually changes.

## Migration Plan

1. Contracts: `StyleProps`, `ColorValue`/`RoleRef`, `elementStyles`, resolver helpers, optional `storeTheme`.
2. DB: add nullable `stores.theme_tokens`; migration.
3. Runtime: atom library + StyleProps→CSS; root-var resolver merges `storeTheme`.
4. Resolver: pass `storeTheme` (null) through `/runtime/v1/config`.
5. Verify with a harness mounting atoms with role-refs + per-element overrides; confirm existing widgets unchanged.

Rollback: storeTheme is null and atoms are unused by production widgets, so reverting is isolated to the
new files + the (inert) column.

## Open Questions

- Final atom-id naming convention for repeated items (rows/sections) — settle in 3c when migrating.
- Whether `fontSize` scale should be absolute (px) or relative (rem/em) — MVP: a bounded rem scale.
