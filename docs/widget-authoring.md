# Guía: autoría de un widget NubeWidgets

Checklist para agregar o migrar un widget con paridad storefront ↔ checkout.

## 1. Block definition (`@nube/blocks`)

- [ ] Crear `packages/blocks/src/blocks/<key>.ts` con `configSchema`, `contentFields`, `presets`
- [ ] Declarar `editableElements` usando constantes de `packages/blocks/src/elements/<key>.ts`
- [ ] Registrar en `packages/blocks/src/registry.ts`

## 2. Element IDs (`@nube/blocks/elements`)

```ts
export const MY_WIDGET_ELEMENTS = {
  container: "container",
  title: "title",
  cta: "cta",
} as const;
```

Exportar desde `packages/blocks/src/elements/index.ts`.

## 3. Storefront CSS (capa 2)

- [ ] Si el widget necesita estilos propios: `packages/runtime/src/css/<key>.css.ts`
- [ ] Registrar chunk en `packages/runtime/src/css/index.ts` → `WIDGET_CSS`
- [ ] Usar `--nw-*` vars y `--nw-hover-*` para estados hover (ver ADR 004)

## 4. Storefront renderer

- [ ] `packages/runtime/src/render/<key>.ts`
- [ ] Usar `atom()`, `nwButton`, etc. con `atomId` = constantes de elements
- [ ] Pasar `block.element_styles` como `overrides` a atoms
- [ ] Para filas no-atom (ej. product cards): `resolveElementHoverVars(id, overrides)` en inline style
- [ ] Registrar en `packages/runtime/src/render/registry.ts`:

```ts
"my-widget": { render: renderMyWidget, css: MY_WIDGET_CSS, sdk: true },
```

## 5. SDK widget (solo si `supportedPlacements` incluye `checkout`)

- [ ] `packages/sdk-runtime/src/widgets/<key>.tsx`
- [ ] Importar estilo desde `@nube/style-kernel/sdk` via `../types`
- [ ] Importar element IDs desde `@nube/blocks/elements`
- [ ] Usar `variant="transparent"` + `style` completo (evitar que TN design system pise tokens)
- [ ] Registrar en `packages/sdk-runtime/src/registry.ts`

## 6. Estilo por elemento (capas 3–4)

**Siempre via kernel — no merge manual:**

```ts
// Storefront (atoms)
atom("button", { atomId: EL.cta, overrides, style: { background: "accent" } });

// SDK
resolveElementStyle(EL.cta, block.element_styles, baseStyle, theme);
sdkStyleWithHover(base, resolveElementHoverStyle(EL.cta, block.element_styles, theme));
```

## 7. Animaciones

- Merchant elige `theme.animation` en el editor (global por instancia)
- Storefront: automático via `smart-block.ts` + `storefrontEntranceCss()`
- SDK: merge `sdkEntranceStyle(theme.animation)` en container style
- Hover: `StyleProps.hover` en inspector → capa 4

## 8. Verificación

- [ ] Preview en dashboard (iframe storefront runtime)
- [ ] Smoke en checkout si hay SDK mount
- [ ] `pnpm --filter @nube/style-kernel test`
- [ ] `pnpm typecheck`

## Estructura de archivos objetivo

```
packages/blocks/src/blocks/<key>.ts
packages/blocks/src/elements/<key>.ts
packages/runtime/src/css/<key>.css.ts          # si aplica
packages/runtime/src/render/<key>.ts
packages/sdk-runtime/src/widgets/<key>.tsx   # si checkout
```

## Qué no hacer

- Strings sueltos para element ids en renderers
- Framer Motion / GSAP en runtimes
- Duplicar maps RADIUS/SPACE/FONT fuera de `@nube/style-kernel`
- `switch (definition_key)` manual en `main.tsx` — usar registry
