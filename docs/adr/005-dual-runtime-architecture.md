# ADR 005 — Arquitectura dual-runtime extensible

- **Estado:** Aceptado
- **Fecha:** 2026-06-18
- **Ámbito:** `@nube/style-kernel`, `@nube/runtime`, `@nube/sdk-runtime`, `@nube/blocks`
- **Relacionado:** ADR 004 (cascada de 4 capas), ADR 0001 (Web Components)

## Contexto

NubeWidgets renderiza el mismo catálogo de widgets en storefront (Shadow DOM + CSS) y checkout (Nube SDK Web Worker + JSX). Sin una arquitectura compartida, cada widget duplica resolución de tema, estilos por elemento, hover y animaciones — con riesgo de paridad rota y mantenimiento costoso.

## Decisión

### Un contrato, dos adaptadores, cero magia

| Capa | Responsable | Superficies |
|------|-------------|-------------|
| Contrato | `@nube/contracts`, `@nube/blocks` | API, editor, ambos runtimes |
| Kernel de estilo | `@nube/style-kernel` | Lógica isomórfica (sin DOM/JSX) |
| Adaptador storefront | `@nube/style-kernel/storefront` | CSS vars, atoms, `@keyframes` |
| Adaptador checkout | `@nube/style-kernel/sdk` | `style` props, `&:hover`, entrance approx |
| Capa 2 visual | `runtime/src/css/*` + defaults en widgets | CSS por widget |
| Mount | `runtime/render/registry.ts`, `sdk-runtime/registry.ts` | Registro simétrico |

### Animaciones: CSS-first, tokens acotados

- **No** Framer Motion, GSAP ni React en runtimes.
- `ThemeTokens.animation`: `none | fade | slide-up | scale`.
- Storefront: `@keyframes` inyectados en Shadow DOM via `storefrontEntranceCss()`.
- SDK: `sdkEntranceStyle()` → `transition`/`opacity` en container al montar.
- Hover: `StyleProps.hover` → `--nw-hover-*` (storefront) + `sdkStyleWithHover()` (checkout).

### Element IDs estables

Cada widget exporta constantes en `@nube/blocks/elements/<key>.ts`. El editor, vanilla renderer y SDK widget importan los mismos ids — nunca strings sueltos en tres lugares.

### Registries simétricos

```ts
// Storefront
WIDGET_REGISTRY[key] = { render, css, sdk: boolean }

// Checkout
SDK_WIDGET_REGISTRY[key] = { mount }
```

Agregar un widget = block definition + CSS chunk + render + [opcional] SDK widget + entradas en ambos registries.

## Consecuencias

- Duplicación de **markup** (DOM vs JSX) sigue siendo necesaria; duplicación de **estilo** se elimina via kernel.
- `@nube/style-kernel` depende de `@nube/contracts` (types + schemas en build-time; types-only en bundle SDK).
- CSS modular por widget reduce payload: solo se inyecta el chunk del widget montado.
- Nuevos widgets con placement `checkout` deben registrar SDK mount antes de ship.

## Referencias

- Guía operativa: `docs/widget-authoring.md`
- Cascada de estilos: `docs/adr/004-widget-style-cascade.md`
