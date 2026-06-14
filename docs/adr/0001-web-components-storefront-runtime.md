# ADR 0001 — Web Components (Custom Elements + Shadow DOM) para el runtime del storefront

- **Estado:** Aceptado
- **Fecha:** 2026-06-12
- **Ámbito:** `@nube/runtime` (solo el código que corre en la tienda del comerciante). **No** aplica al dashboard.
- **Relacionado:** `openspec/changes/bootstrap-mvp/design.md` → D6.

## Contexto

El runtime de NubeWidgets se inyecta como un `<script>` dentro del theme de Tiendanube del
comerciante (vía el loader registrado en el Partners Portal). Eso impone restricciones duras:

1. **Entorno hostil y desconocido.** Hay miles de themes, cada uno con su propio CSS arbitrario:
   resets agresivos, reglas globales (`button{}`, `img{}`, `*{box-sizing}`), utilidades, etc.
   No controlamos ni conocemos ese CSS.
2. **No debemos romper la tienda.** Nuestro CSS no puede filtrarse y alterar el layout del theme.
3. **Peso importa.** Es un script de terceros en el critical path de una página de e-commerce;
   los comerciantes miran el page speed.
4. **Multi-instancia.** Puede haber varios widgets en la misma página (PDP, cart) y deben coexistir
   sin colisiones de clases/IDs entre sí ni con el theme.
5. **Multi-tenant + theming por instancia.** Cada bloque trae sus propios `ThemeTokens`.

## Decisión

Renderizar cada bloque como un **Custom Element** (`<nube-smart-block>`) con **Shadow DOM** abierto.
Implementación en `packages/runtime/src/smart-block.ts`:

- `connectedCallback` monta el bloque y engancha un `IntersectionObserver` por elemento para emitir
  `block_viewed`.
- El CSS base (`packages/runtime/src/css.ts`, `BASE_CSS`) se inyecta **dentro** del shadow root.
- Los `ThemeTokens` se aplican como **CSS custom properties** (`--nw-*`) en el div `.nw-root`.
- El bundle es **vanilla** (sin framework): construcción de DOM imperativa con el helper `el()`
  (`packages/runtime/src/render/dom.ts`). El `runtime.js` resultante pesa ~14kb.
- El dashboard, en cambio, usa React + Tailwind + shadcn. Ambos targets se alimentan de la **misma
  definición de bloque** en `@nube/blocks`, pero renderizan distinto.

## Razones

1. **Aislamiento bidireccional (el driver principal).** El Shadow DOM corta el CSS en ambas
   direcciones: el theme no entra y nos rompe, y nosotros no salimos y rompemos al theme. Evita una
   guerra de `!important`/especificidad contra CSS que no conocemos.
2. **Cero framework en la tienda.** API nativa del browser → bundle chico, sin arrastrar React/Vue
   al storefront.
3. **Encapsulación y lifecycle limpios.** Punto de montaje claro, observer por instancia, nodos
   autocontenidos insertados en su anchor.
4. **Multi-instancia seguro.** El scoping del Shadow DOM elimina colisiones de clases/IDs.
5. **Desacople del dashboard.** El editor rico nunca corre dentro de la tienda del comerciante.

## Alternativas consideradas

- **iframe.** Aislamiento máximo, pero pesado, sizing/responsive incómodo, red extra, y —decisivo—
  un **modal quedaría atrapado dentro del frame** (no se puede hacer overlay sobre la página).
  Descartado: overkill y bloquea casos de uso (ver `content-modal`).
- **divs con prefijos de clase (BEM, sin Shadow DOM).** Más liviano pero **sin aislamiento real**:
  el CSS del theme igual nos pega y el nuestro puede filtrarse. Frágil contra themes desconocidos.
- **Mandar React/Preact al storefront.** Peso de bundle y *aún así* habría que resolver el
  aislamiento de estilos por separado.

## Consecuencias

### Positivas

- Render robusto y predecible sobre cualquier theme.
- Bundle liviano, sin dependencias de framework en el storefront.
- Cada widget es independiente y componible en la misma página.

### Costos aceptados

- **Ergonomía de desarrollo:** DOM imperativo (`el()`) en vez de JSX → más verboso.
- **Gotchas del Shadow DOM.** Hay que tenerlos presentes:
  - Las CSS custom properties (`--nw-*`) **solo heredan a descendientes**. El overlay del modal
    debe vivir **dentro** de `.nw-root` (no como hermano en el shadow root), o los `var(--nw-*)`
    resuelven a vacío. (Fue un bug real en `content-modal`: tarjeta transparente + texto negro;
    fix = mover el overlay dentro de `.nw-root`.)
  - `position: fixed` puede romperse si un ancestro del host tiene `transform`/`filter`/`perspective`.
  - Los eventos que deben cruzar el límite del shadow requieren cuidado (usamos un emitter propio).
- **Sin SSR:** el widget renderiza client-side después de traer la config (`/runtime/v1/config`).

## Notas de implementación

- Anchors por contexto con fallback + selector configurable por placement
  (`packages/runtime/src/anchors.ts`); si no hay anchor, se omite sin romper la página.
- Eventos vía beacon (`text/plain` para evitar preflight CORS).
