# Wigy — Análisis de catálogo y mapeo a NubeWidgets

Fuente: https://wigy.app/todos (catálogo público de Wigy, app de widgets para Tiendanube).
Objetivo: entender qué ofrece el competidor de referencia, cuáles ya cubrimos, qué nos falta, y
qué capabilities nuevas necesita nuestro engine para alcanzarlo/superarlo.

Recordatorio de nuestra arquitectura: cada widget = **definición** en `@nube/blocks` (config schema
Zod + presets + `contentFields` que generan el editor) + **template** en `@nube/runtime` (Web
Component vanilla) + **placement** (`pdp`/`cart`) + **eventos** (`block_viewed/clicked/submitted/
assisted_add_to_cart`). El editor se genera solo desde `contentFields`. Adicionalmente tenemos algo
que Wigy no muestra: **eventos + motor de recipes/automations** (bloques "smart").

## Catálogo completo (41 widgets) y mapeo

Tiers: **T1** = encaja directo (contenido/visual inline). **T2** = necesita nuevo *render mode*
(bar/floating/overlay/global). **T3** = necesita integración/datos nuevos. **T4** = pesado, fuera de MVP.

| # | Widget (Wigy) | Para qué sirve | Cómo lo construimos | Tier |
|---|---|---|---|---|
| 1 | Productos complementarios | cross-sell bajo "Agregar al carrito" | `bundle-cross-sell` (ya existe); add-to-cart real → cart API | T1/T3 |
| 2 | Bundle de cantidad | descuento por volumen del mismo producto | `bundle-quantity`; precio real → cart API | T1/T3 |
| 3 | Bundle 2x1 / 3x2 | packs promocionales | `bundle-promo` | T1/T3 |
| 4 | Slider de videos | carrusel de videos del producto | `media-slider` (modo video) | T1 |
| 5 | Barra de acción | barra inferior fija con add-to-cart | `action-bar` → render mode **bar** + cart API | T2/T3 |
| 6 | Mensaje de alerta | aviso sobre el título | `alert-message` (inline anclado) | T1 |
| 7 | Mensaje de garantía | confianza bajo el botón | variante de `trust-benefits` | T1 |
| 8 | Reseñas de clientes | prueba social (grid con fotos) | `reviews` → **entidad reviews** (store/import/moderación) | T3 |
| 9 | Banner superior | banner fijo top con texto+botón | `announcement-bar` → render mode **bar** + **global** | T2 |
| 10 | Banner deslizante | mensajes rotando | `announcement-bar` (modo slide) | T2 |
| 11 | Badge de envío | mensaje de envío | `payment-badges` (icono+texto) | T1 |
| 12 | Badge de cuotas | señal de cuotas | `payment-badges` | T1 |
| 13 | Badge de transferencia | señal de transferencia | `payment-badges` | T1 |
| 14 | Cupón de descuento | badge de cupón | `coupon-badge` (display); emisión real → T3 | T1/T3 |
| 15 | Preguntas frecuentes | resuelve objeciones | `faq` (acordeón, repeater) | T1 |
| 16 | Cuenta regresiva | urgencia | `countdown` (timer client-side; opcional ligar a cupón/automation) | T1 |
| 17 | Pack complementarios (checkboxes) | armar pack y agregar | `bundle-pack` + cart API | T2/T3 |
| 18 | Comparador antes/después | demuestra resultado | `before-after` (slider) | T1 |
| 19 | Lista de beneficios | confianza | `trust-benefits` (ya existe) | T1 |
| 20 | Tabla de talles | reduce devoluciones | `size-chart` (modal liviano) | T1 |
| 21 | Probador virtual | try-on cámara/AR | fuera de MVP | T4 |
| 22 | Caja de opiniones | testimonios (carrusel) | `testimonials` (config simple) o parte de `reviews` | T1/T3 |
| 23 | Caja de contacto | formulario de contacto | variante de `lead-capture` (usa `block_submitted`) | T1 |
| 24 | Slider de imágenes | galería secundaria | `media-slider` | T1 |
| 25 | Información de envío | claridad de entrega | `shipping-info` | T1 |
| 26 | Información de despacho | urgencia de despacho | `shipping-info` (modo despacho) | T1 |
| 27 | Pestañas de información | organiza specs | `tabs` (repeater) | T1 |
| 28 | Favoritos | wishlist | `wishlist` → datos de cliente + estado | T3 |
| 29 | Video y texto | storytelling | `media-text` | T1 |
| 30 | Imágenes y texto | storytelling | `media-text` | T1 |
| 31 | Columnas de imágenes y texto | tarjetas multi-columna | `media-text` (variante columnas) | T1 |
| 32 | Texto libre | flexibilidad (HTML) | `rich-text` | T1 |
| 33 | Pasos | explica uso del producto | `steps` (timeline, repeater) | T1 |
| 34 | Comparador de marca | diferenciación competitiva | `comparison-table` | T1 |
| 35 | Video flotante | botón flotante de video | `floating-video` → render mode **floating** | T2 |
| 36 | Botón de WhatsApp | contacto flotante | `floating-whatsapp` → render mode **floating** (usa `whatsapp_link`) | T2 |
| 37 | Raspá y ganá | popup scratch para cupón | `scratch-coupon` → render mode **overlay** + emisión cupón | T2/T3 |
| 38 | Tags | etiquetas sobre imágenes | `image-tags` (inline anclado) | T1 |
| 39 | Girá y ganá | ruleta para cupón | `spin-coupon` → render mode **overlay** + emisión cupón | T2/T3 |
| 40 | Aviso de stock | suscripción back-in-stock | `back-in-stock` → estado producto + cliente + notificación | T3 |
| 41 | Pop-up | popup con countdown + captura email | `popup-capture` → render mode **overlay** (lead-capture + cupón) | T2/T3 |

### Resumen por tier
- **T1 (encaja directo):** ~22 widgets. Esfuerzo bajo: ~1 definición + 1 template c/u. Ya tenemos `bundle-cross-sell` y `trust-benefits`.
- **T2 (render modes nuevos):** ~9 widgets. Desbloqueados por **una sola** capability (ver abajo).
- **T3 (integraciones/datos):** ~7 widgets. Cada uno es un sub-proyecto (reviews, cupones, stock/favoritos, cart API).
- **T4 (pesado):** 1 (probador virtual). Descartado para MVP.

## Capabilities nuevas que se desprenden

1. **Render modes / placement extendido.** Hoy placement = `pdp|cart` **inline**. Necesitamos:
   - nueva location `global` (site-wide) y
   - campo **`render_mode`**: `inline | bar | floating | overlay`.
   - El runtime debe saber montar cada modo: sticky bars, botón flotante (portal a esquina),
     modal con scrim. Es extensión de `RenderableBlock` + `anchors`/mount. **Desbloquea ~9 widgets.**
2. **Display dirigido por intención (nuestra ventaja).** Los overlays/nudges pueden dispararse por
   **eventos** (exit-intent, scroll %, "visto N veces", idle) y por el **workflow engine** (`toggle_block`
   ya existe). Wigy los dispara estáticos/por tiempo; nosotros por comportamiento real.
3. **Emisión de cupones.** Acción `activate_coupon` + Tiendanube Coupons/Discounts API (requiere scope).
   Alimenta los widgets gamificados (scratch/spin/popup) y el flujo lead-capture → cupón.
4. **Store de reseñas/UGC.** Entidad `reviews` (persistencia + moderación + import). No cabe en `config`.
5. **Cart API / NubeSDK (fase 2).** Para `action-bar`, packs con add-to-cart real y `assisted_add_to_cart`
   preciso. Hoy `assisted_add_to_cart` es heurístico.

## Lectura estratégica
- **El core es el correcto.** Sumar T1 es barato y nos da paridad de catálogo rápido.
- **El gap de mayor ROI es `render_mode`**: una capability desbloquea ~9 widgets de alto impacto
  (banners, barras, flotantes, popups).
- **No competimos por cantidad de widgets, sino porque los nuestros son "smart"** (eventos + recipes).

## Bloques nuevos propuestos (diferenciador, no copia)

### 1. Smart Nudge — oferta dirigida por intención ⭐
Bloque (overlay o inline) que permanece **oculto** y aparece/cambia según el comportamiento real,
usando nuestro engine de eventos + recipes:
- Visto 3× sin convertir → aparece con cupón (`viewed-n-times` → `toggle_block` + `activate_coupon`).
- Interactuó pero no agregó al carrito en X min → nudge de envío gratis.
- Volvió a la PDP en otra sesión → "¿seguís pensándolo? -10%".
Es el empaquetado de lo que ya construimos. **Wigy no tiene motor de eventos → diferenciador defendible.**

### 2. Win-back en carrito
Si hubo `assisted_add_to_cart` pero no checkout → urgencia/cupón en el carrito.

### 3. Bundle adaptativo
El cross-sell cambia su recomendación según qué bloques/productos miró el visitante (eventos).

## Plan de specs por etapas (propuesto)
Cada etapa = un OpenSpec change independiente y deployable:

- **Etapa A — `add-render-modes`** ✅ **implementada** (`openspec/changes/add-render-modes/`):
  `placement.location=global` + `render_mode` (inline/sticky/floating/overlay) en runtime, editor
  con picker de modo + slot gateado, y Smart Nudge (floating) / content-modal (overlay) migrados al
  mecanismo genérico. **Alcance reducido tras los slots SDK** — ver "Ajuste: render_mode con slots
  SDK" abajo. Pendiente follow-up: a11y del overlay (focus trap + scroll-lock) y barras sticky por
  borde (hoy MVP: una sola arriba, las demás degradan a inline).
- **Etapa B — `add-content-blocks`** (T1): faq, size-chart, tabs, media-text, rich-text, steps,
  media-slider, before-after, comparison-table, payment-badges, shipping-info, alert-message,
  countdown, image-tags, contact-box (variante lead-capture).
- **Etapa C — `add-bars-and-floating`** (T2, depende de A): announcement-bar, action-bar,
  floating-whatsapp, floating-video.
- **Etapa D — `add-smart-nudge`** (diferenciador, depende de A + workflow): el bloque Smart Nudge.
- **Etapa E — `add-coupon-engine`** (T3, depende de A overlay): emisión de cupones (TN API) +
  scratch-coupon, spin-coupon, popup-capture.
- **Etapa F — `add-reviews`** (T3): entidad reviews + bloques reviews/testimonials.
- **Etapa G — fase 2**: cart API/NubeSDK (action-bar real, packs), back-in-stock, favoritos, probador virtual.

## Decisiones tomadas (2026-06-11)
- **Orden:** arrancamos por **D (Smart Nudge)** — el diferenciador. Se hace **autocontenido** (su
  propia presentación toast/inline + triggers client-side), sin depender de la Etapa A; A generaliza
  la presentación después.
- **Granularidad:** **un OpenSpec change por etapa** (mismo flujo que `bootstrap-mvp`).
- **Cupones (Etapa E):** **emisión real vía Tiendanube API** (requiere re-autorizar la app con scope
  de cupones/descuentos). En D el nudge muestra un código configurado; la emisión dinámica llega en E.
- **Reseñas (Etapa F):** **diferida a fase 2**.
- Primer change creado y validado: `openspec/changes/add-smart-nudge/`.

## Ajuste: render_mode con slots SDK (2026-06-13)

Se integraron los **slots oficiales de Nube SDK** como anchors (`data-nubesdk-slot=…`):
`packages/contracts/src/nube-slots.ts` (catálogo de slots PDP/cart), `contracts/src/anchors.ts`
(`ANCHOR_PRESETS` para el editor + `AUTO_ANCHOR_CHAINS` con slots primero, legacy último), y
`runtime/src/anchors.ts` (resuelve la cadena y monta *dentro* del slot con `append`). Esto **cambia
el alcance de `render_mode`**: los slots ya resuelven el problema difícil (el posicionamiento
**inline** fino), así que `render_mode` solo se ocupa de lo que el slot **no** puede expresar.

**Qué resuelven los slots (ya hecho, NO es render_mode):**
- Posición inline fina en la PDP (17 slots: después de descripción, precio, nombre, add-to-cart,
  medios de pago, envío, header, footer…) y en el carrito (6 slots).
- **Barra estática** full-width = widget inline en `after_header` / `before_footer`. No necesita modo.
- **Panel lateral** = widget inline en `drawer_left` / `drawer_right` (el theme provee el drawer).

**Qué sigue necesitando `render_mode` (Etapa A, alcance recortado):**
| modo | qué agrega el runtime | anchor/slot |
|---|---|---|
| `inline` *(default)* | nada: monta en el slot elegido, en flujo | **lo elige el slot picker** |
| `sticky` | barra fija pinned (top/bottom) con `position:sticky/fixed` | irrelevante (attach a `body`) |
| `floating` | contenedor fijo en esquina (burbuja/botón) | irrelevante (attach a `body`) |
| `overlay` | scrim + diálogo centrado (portal); el **trigger** sí va inline en el slot | trigger usa el slot; el modal flota |

**Reglas de montaje:**
- `inline` → `resolveAnchor` + `insertAt` actuales (slot append / legacy after). Sin cambios.
- `sticky` / `floating` → el runtime crea el wrapper posicionado y lo **adjunta a `document.body`**
  (no al slot) para esquivar el gotcha de `position:fixed` bajo ancestros con `transform` (ver ADR
  0001). El slot/anchor se ignora para la posición visual.
- `overlay` → el runtime monta un **wrapper-portal que lleva las CSS vars del tema** (`--nw-*`) y el
  scrim; generaliza el fix puntual de `content-modal`. El trigger se renderiza inline en el slot.

**Migración de los widgets existentes (parte de Etapa A):**
- **Smart Nudge** (hoy `:host{position:fixed}` autocontenido) → `render_mode=floating`; el runtime
  posiciona, el widget solo dibuja contenido.
- **content-modal** (hoy overlay propio dentro de `nw-root`) → `render_mode=overlay`; el
  wrapper-portal del runtime lleva las vars y el scrim. El trigger queda inline en el slot.
- **bundle / trust / lead-capture** → `render_mode=inline` (default) + slot del picker. Sin cambios
  de comportamiento.

**Impacto en Etapas B/C:** la mayoría de "barras" de la Etapa C que eran estáticas pasan a ser
**contenido inline en slot** (Etapa B), no modos nuevos. La Etapa C real se reduce a lo que requiere
posición fija: `sticky` bar y `floating` (whatsapp/video). `action-bar` con add-to-cart real sigue
en fase 2 (cart API/NubeSDK).

**Contrato:** `render_mode` es un campo por placement, hermano de `anchor`: agregar a
`placements.render_mode` (schema), `Placement`, `UpsertPlacementInput` y `RenderableBlock`
(default `inline`, retrocompatible).
