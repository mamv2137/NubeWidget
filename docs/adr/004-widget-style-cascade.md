# ADR 004 — Cascada de estilos de 4 capas para widgets

- **Estado:** Aceptado
- **Fecha:** 2026-06-17
- **Ámbito:** `@nube/runtime` (storefront) y `@nube/sdk-runtime` (checkout). Aplica a todos los widgets actuales y futuros.
- **Relacionado:** ADR 0001 (Web Components / Shadow DOM), `packages/contracts/src/style.ts`, `packages/runtime/src/atoms/`.

## Contexto

NubeWidgets renderiza los mismos widgets (countdown, trust-benefits, lead-capture, etc.) en dos superficies con stacks radicalmente distintos:

- **Storefront (PDP/cart):** runtime vanilla (`@nube/runtime`), Web Components con Shadow DOM, CSS custom properties `--nw-*`.
- **Checkout:** runtime Nube SDK (`@nube/sdk-runtime`), Web Worker, componentes JSX de `@tiendanube/nube-sdk-jsx`.

Ambas superficies necesitan que el comerciante pueda aplicar su marca global **y** sobreescribir elementos específicos de instancias concretas. Sin un modelo unificado, cada widget termina implementando theming de forma ad-hoc, las garantías del producto se rompen, y la paridad entre superficies se pierde.

La necesidad de documentar este modelo surge al identificar que el sistema tiene **4 capas**, no 3 como estaba implícito en los comentarios del código anterior.

## Decisión

### El modelo de 4 capas

Todo widget, en toda superficie, debe respetar esta cascada de prioridad creciente:

```
┌─────────────────────────────────────────────────────────────┐
│  CAPA 4 — Override por elemento (merchant, por instancia)   │  ← mayor prioridad
│  element_styles[elementId] → StyleProps                     │
├─────────────────────────────────────────────────────────────┤
│  CAPA 3 — Tema de marca (merchant, global por instancia)    │
│  ThemeTokens → --nw-* vars (storefront)                     │
│             → resolveTheme() values (checkout SDK)          │
├─────────────────────────────────────────────────────────────┤
│  CAPA 2 — Base del widget (creator, NubeWidgets)            │
│  Estructura, espaciado, qué elementos existen               │
│  Storefront: css.ts (.nw-bundle-*, etc.)                    │
│  Checkout:   defaults en resolveTheme() y props del widget  │
├─────────────────────────────────────────────────────────────┤
│  CAPA 1 — Superficie base (host, no overrideable)           │
│  Storefront: browser defaults + CSS del theme del comercio  │
│  Checkout:   design system de Tiendanube (Button, etc.)     │
└─────────────────────────────────────────────────────────────┘  ← menor prioridad
```

### Principio no negociable

**Todos los widgets en todas las superficies deben soportar las 4 capas.** Un countdown con `element_styles.container.background = "red"` debe mostrar rojo sin importar el color primario del tema de marca, y debe comportarse idénticamente en el PDP y en el checkout.

### Definición por capa

**Capa 1 — Superficie base.** El host aplica sus propios estilos de sistema de diseño. No está bajo nuestro control y no intentamos sobreescribirla a nivel de componente. El Shadow DOM (storefront) nos aísla de ella; en checkout, los componentes SDK heredan el design system de Tiendanube.

**Capa 2 — Base del widget.** Controlada enteramente por NubeWidgets. Define qué elementos componen el widget, su layout, ritmo de espaciado y tamaños tipográficos por defecto. En storefront vive en `packages/runtime/src/css.ts`; en checkout SDK son los valores por defecto en `resolveTheme()` y los `style` props de cada componente.

**Capa 3 — Tema de marca.** El comerciante configura por instancia de bloque en el dashboard: color de acento, fondo, texto, muted, borde, radio, espaciado, fuente, sombra, animación. Schema: `ThemeTokens` en `packages/contracts/src/theme.ts`. Aplicación:
- Storefront: CSS custom properties `--nw-*` en `.nw-root`.
- Checkout SDK: `resolveTheme(block.theme)` → valores pasados como `background`, `color`, `style` props.

**Capa 4 — Override por elemento.** El comerciante sobreescribe elementos específicos de una instancia concreta (ej: fondo rojo en el contenedor del countdown, aunque el tema use azul). Schema: `ElementStyles = Record<string, StyleProps>` en `packages/contracts/src/style.ts`. Las claves son IDs de elemento semánticos definidos por cada widget (`"container"`, `"title"`, `"cta"`, `"badge"`, etc.). Aplicación:
- Storefront: campo `element_styles` en `block_instances` (DB), aplicado via `atom()` del sistema atómico en `packages/runtime/src/atoms/`.
- Checkout SDK: **brecha activa** — ver sección Consecuencias.

## Diagrama de cascada (resolución en runtime)

```
block_instances.element_styles  ← API → SdkBlock / RuntimeBlock
        │
        ▼
resolveElementStyle(elementId, elementStyles, baseStyle)
        │  layer 4 wins over layer 3
        ▼
resolveTheme(block.theme)       ← ThemeTokens
        │  layer 3 wins over layer 2
        ▼
widget base styles              ← css.ts / component defaults
        │  layer 2 wins over layer 1
        ▼
surface base                    ← host CSS / TN design system
```

## Consecuencias

### Storefront — completamente implementado

Las 4 capas están operativas:
- Capa 2: `packages/runtime/src/css.ts` (clases `.nw-bundle-*`, `.nw-trust-*`, etc.)
- Capa 3: `--nw-*` CSS vars en `.nw-root` por instancia.
- Capa 4: `atom()` acepta `overrides?: ElementStyles`; `resolveAtomStyle()` en `packages/runtime/src/atoms/atom.ts` fusiona layer 3 (var CSS) con layer 4 (inline styles), donde layer 4 siempre gana.

### Checkout SDK — brecha en capa 4

Estado actual:
- Capa 2 y 3: operativas via `resolveTheme()`.
- Capa 4: **`element_styles` llega en `SdkBlock` desde la API pero no está en el tipo `SdkBlock` en `packages/sdk-runtime/src/types.ts` y no se pasa a los `style` props de los componentes widget.**

La brecha tiene impacto en producto: un comerciante que configura un override por elemento en el dashboard lo ve aplicado en el PDP pero no en el checkout, rompiendo la paridad prometida.

### Costo aceptado

Cada widget que corra en el SDK runtime debe mapear sus IDs de elemento a los `style` props correctos. Este mapeo es explícito por diseño — no hay magia por convención — para que sea auditable y no rompa silenciosamente cuando cambia la estructura de un widget.

## Notas de implementación para cerrar la brecha en SDK runtime

**1. Agregar `element_styles` a `SdkBlock`** (`packages/sdk-runtime/src/types.ts`):

```ts
import type { ElementStyles } from "@nube/contracts";

export interface SdkBlock {
  // ... campos existentes ...
  element_styles?: ElementStyles;
}
```

**2. Agregar `resolveElementStyle()`** (mismo archivo u helper nuevo):

```ts
import type { StyleProps } from "@nube/contracts";

/**
 * Fusiona el estilo base (layer 3) con el override por elemento (layer 4).
 * Layer 4 siempre gana. Devuelve undefined si no hay nada que aplicar.
 */
export function resolveElementStyle(
  elementId: string,
  elementStyles: ElementStyles | undefined,
  baseStyle?: StyleProps,
): StyleProps | undefined {
  const override = elementStyles?.[elementId];
  if (!override && !baseStyle) return undefined;
  return { ...baseStyle, ...override };
}
```

**3. Usarlo en cada componente widget.** Ejemplo para un widget `cross-sell`:

```ts
const containerStyle = resolveElementStyle("container", block.element_styles, {
  background: theme.bg,
  borderRadius: theme.radius,
  padding: theme.space,
});
```

**4. IDs de elemento por widget.** Cada widget define sus propios IDs en un enum o constante colocada junto al componente. Deben coincidir con los IDs que usa el inspector del dashboard para construir las claves de `element_styles`.

**5. Orden de trabajo sugerido:**
1. Patch `SdkBlock` type + `resolveElementStyle()` helper.
2. Implementar por widget en orden de uso en checkout (cross-sell primero, luego los demás).
3. Smoke test: crear instancia en dashboard con override de color en un elemento, verificar en checkout que el color sobreescrito se renderiza.
