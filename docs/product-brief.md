# Brief de Producto — NubeWidgets

> Documento de contexto para el LLM agentic Product Manager. Última actualización: 2026-06.
> Producto **español-first** para tiendas Tiendanube/Nuvemshop.

## 0. Cómo usar este documento (meta)

Sos un Product Manager agentic trabajando sobre **NubeWidgets**, una app embebida para tiendas **Tiendanube/Nuvemshop**. Este brief te da: (a) el estado real del producto hoy, (b) la visión hacia dónde vamos, (c) material de brainstorming sobre widgets y un builder de automatizaciones tipo n8n. Tu trabajo es ayudar a darle forma: priorizar, proponer specs, cuestionar supuestos.

---

## 1. Qué es NubeWidgets (contexto)

Plataforma SaaS que permite a comerciantes de Tiendanube **insertar widgets de conversión y contenido** en su storefront (página de producto, carrito, checkout, global) **sin tocar el código del theme**, y **automatizar acciones** según el comportamiento del visitante.

**Stack:** monorepo `pnpm` + `turbo`. Next.js App Router (dashboard), runtime vanilla JS bundleado con esbuild (storefront), Drizzle ORM + Postgres, contracts-first con Zod. Auth vía OAuth de Tiendanube + cookie HMAC.

**Arquitectura clave — "registry-driven":** cada widget es UN archivo de definición (`@nube/blocks`) + UN renderer (`@nube/runtime`). Agregar un widget no requiere tocar el editor ni la UI: el dashboard renderiza el formulario de configuración genéricamente desde los `contentFields` de la definición. **Esto es nuestra mayor ventaja: el costo marginal de un widget nuevo es bajísimo.**

---

## 2. Inventario actual de Widgets (10)

| Key | Nombre | Placements | Variantes | Eventos | Rol |
|---|---|---|---|---|---|
| `bundle-cross-sell` | Bundle / Cross-sell | pdp, cart, checkout | full, compact | viewed, clicked, **assisted_add_to_cart** | Conversión |
| `lead-capture` | Lead capture / Coupon unlock | pdp, cart | inline, card | viewed, clicked, **submitted** | Captura |
| `smart-nudge` | Smart Nudge (exit/scroll) | pdp, cart | toast | viewed, clicked | Conversión |
| `content-modal` | Modal de contenido (guía talles) | pdp, cart | rich, table | viewed, clicked | Contenido |
| `style-reel` | Sección estilo Reels/TikTok | pdp | cards, gallery | viewed, clicked | Contenido |
| `trust-benefits` | Trust & Benefits | pdp, cart | grid, row | viewed, clicked | Confianza |
| `product-wishlist` | Favoritos (corazón sobre imagen) | pdp, global | default | viewed, clicked | Engagement |
| `product-faq` | FAQ Accordion | pdp | default, bordered | viewed, clicked | Contenido |
| `content-tabs` | Tabs de contenido | pdp | default, pills | viewed, clicked | Contenido |
| `image-text` | Imagen + Texto | pdp | 50/50, wide-image | viewed, clicked | Contenido |

**Observación:** solo `bundle-cross-sell` toca checkout (Nube SDK) y emite `assisted_add_to_cart`. El catálogo está fuertemente cargado a **contenido PDP** y poco a **conversión medible** y **carrito/checkout**.

### Tipos de campo de configuración disponibles (`ContentField`)

`text`, `textarea`, `switch`, `select`, `range`, `product-picker`, `repeater` (lista anidada). Cada campo puede scopear a variantes estructurales.

**No hay todavía:** color picker como field-kind, image/asset uploader, rich-text, date, number puro, condicional entre campos.

### Sistema de Placement (dónde y cómo aparece)

- **Locations:** `pdp`, `cart`, `global`, `checkout`.
- **Render modes:** `inline` (en el flujo), `sticky` (barra fija), `floating` (burbuja esquina), `overlay` (modal con trigger).
- **Anchors:** slots oficiales del **Nube SDK** (ej. `after_product_description`, y los 9 `product_detail_image_*`), hooks legacy (`data-store`, CSS selectors), o selector custom.
- **Targeting:** server-side (`PlacementRules`: por producto/categoría/tag) + client-side (visibilidad en runtime).

---

## 3. UI actual del Dashboard

**Rutas:** `/` (onboarding/conectar tienda), `/blocks` (lista de widgets), `/blocks/new` (catálogo + crear), `/blocks/:id` (editor full-screen), `/metrics`, `/automations`, `/usage` (stub).

**Navegación (`AppSidebar`):** Widgets · Métricas · Automatizaciones · Uso & plan. Chrome neutral shadcn/ui (new-york, base neutral, Tailwind v4, CSS vars en oklch). Sin dark mode (tokens existen, falta toggle). Sin búsqueda global ni notificaciones.

**Editor de widget** (`block-editor.tsx`) — 4 tabs:
1. **Contenido** — formulario generado desde `contentFields` (genérico).
2. **Estilo** — variante estructural + tokens de tema (colores con hints WCAG, tipografía, radius, spacing, shadow, animación).
3. **Elementos** — styling por átomo (click en el preview selecciona el átomo).
4. **Ubicación** — placement (location + render mode + anchor picker + targeting).

**Preview:** doble sistema — `StaticPreview` (aproximación JSX, solo cubre 6 de 10 widgets) y `RuntimePreview` (iframe real con el runtime + simulador de PDP de Tiendanube, postMessage bridge, viewport switcher, fullscreen).

**Flujo de creación:** catálogo (cards con thumb) → elegir preset/estilo → nombrar → crear → editor.

### Fricciones conocidas (input para mejoras)

- Editor denso: panel de 440px + preview compiten en laptops chicas.
- `StaticPreview` desactualizado: los 4 widgets nuevos muestran preview pobre en el catálogo.
- **Drag-from-preview está documentado en el copy pero NO implementado** (props declaradas y sin usar).
- `/usage` es un stub; automatizaciones viven aisladas del flujo de widgets.
- Targeting de categoría/tag usa IDs crudos (no picker buscable como productos).
- Patrones de estilo mezclados (`var(--*)` vs tokens Tailwind).

---

## 4. Eventos, Métricas y Automatizaciones (estado real)

**Eventos:** solo 4 tipos (`block_viewed`, `block_clicked`, `block_submitted`, `assisted_add_to_cart`). Se emiten desde el runtime vía `navigator.sendBeacon` (batch 1200ms) → `POST /ingest/v1/events` → `events_raw` (idempotente) + `event_rollups_daily` (agregados). Metering por plan en `usage_counters`. **No hay** eventos de carrito/checkout/orden como triggers todavía (aunque suscribimos webhooks `order/created`, `order/paid` que hoy se guardan pero no se procesan).

**Automatizaciones — HOY son recipe-based, NO un grafo:**

- `recipes` (catálogo global) define `trigger` + `conditions` + `defaultActions`.
- Activar una receta crea una fila `automations` (puede scopear a un block instance).
- Engine `@nube/workflow` → `evaluateEventForAutomations` corre con `after()` post-respuesta del ingest.
- **Triggers:** `immediate` (funciona), `aggregate` (funciona), `absence` (**stub** — necesita scheduler durable tipo Inngest).
- **Conditions:** `{ path, op: exists|eq|neq, value }` sobre `event.props`.
- **Actions:** `webhook_out`, `email` (Resend), `whatsapp_link`, `activate_coupon` (**stub**), `toggle_block`. Registry de acciones con templating `{{dot.path}}`.
- **UI actual:** solo activar/desactivar recetas + historial de runs. **No hay edición de parámetros ni canvas.**

**Conectores que ya existen:** Tiendanube (OAuth, REST client, products, webhooks inbound parcial, cart storefront), Resend (email), webhook out genérico, WhatsApp (solo link `wa.me`).

**No existen:** Slack, Zapier, n8n, Meta/Google Ads, SMS, CRM, coupon real (falta scope F6), persistencia de leads (tabla existe, sin pipeline).

---

## 5. El Enfoque / Visión (hacia dónde queremos ir)

> **Tesis:** pasar de "una colección de widgets configurables" a una **plataforma de growth para Tiendanube** donde los widgets son los *sensores y actuadores* en el storefront, y un **builder visual de automatizaciones (canvas de grafos tipo n8n)** los interconecta, reaccionando a eventos y ejecutando acciones a través de conectores.

Tres pilares:

1. **Catálogo de widgets más amplio y mejor categorizado**, fácil de configurar (menos fricción, más presets, mejor preview).
2. **Builder de automatizaciones visual** (nodos + edges en canvas) que reemplace/expanda el sistema de recetas plano.
3. **Conectores** (triggers y acciones) que hagan del canvas algo realmente potente.

---

## 6. Brainstorming — Tipos de Widgets

Categorización sugerida:

**A. Conversión / Urgencia** (lo que más mueve la aguja, hoy flojo)
- Contador de stock bajo / "quedan N unidades" (dato real del producto).
- Countdown de oferta / envío gratis con deadline.
- Barra de progreso a envío gratis ("te faltan $X").
- Sticky add-to-cart bar (mobile) con precio + CTA.
- Social proof / "X personas viendo esto" / ventas recientes.
- Order bump / upsell en carrito.

**B. Captura / CRM**
- Pop-up de bienvenida con cupón (overlay/exit más rico).
- Newsletter inline, back-in-stock notify, waitlist.
- Spin-to-win / gamificación de cupón.

**C. Confianza / Prueba social**
- Reviews/ratings (requiere integración o input manual).
- Badges de pago/envío/garantía (expandir `trust-benefits`).
- UGC / galería de Instagram.

**D. Contenido / Merchandising** (hoy sobre-representado)
- Comparador de productos, tabla de specs.
- Video del producto, lookbook.
- Recomendaciones "completá el look".

**Preguntas para el PM:** ¿priorizamos profundidad en conversión (donde está el ROI demostrable vía `assisted_add_to_cart`) o amplitud de catálogo? ¿Qué widgets necesitan datos que hoy NO tenemos (reviews, stock real-time) y requieren nuevos conectores Tiendanube?

### Cómo presentarlos y facilitar configuración (UX)

- **Categorizar el catálogo** (tabs/filtros por objetivo: Vender más, Capturar, Generar confianza, Informar). Hoy es una grilla plana de 10.
- **Más presets por widget** y mejores thumbnails (arreglar `StaticPreview` para los 10).
- **Onboarding por objetivo**: "¿Qué querés lograr?" → recomienda widget + preset + placement + automatización sugerida.
- **Implementar drag-from-preview** (ya está prometido en el copy).
- **Picker buscable** para categorías/tags (igual que productos).
- **Field-kinds nuevos**: color, image-upload, rich-text, condicionales.
- **Live preview para los 10** (hoy solo 2 usan runtime real).

---

## 7. Builder de Automatizaciones tipo n8n (gran objetivo)

Objetivo: **canvas de grafos, nodos interconectados, ejecución automática, conectores diferentes.**

### Qué reusar (ya existe y es sólido)

- **Taxonomía de eventos + pipeline de ingest** → base para *trigger nodes*.
- **Registry de acciones con dispatch por `type` + templating `{{dot.path}}`** → patrón natural para *action nodes* pluggables.
- **Historial de ejecución** (`automation_runs`, `action_executions`) → ya modela runs y pasos.
- **Contracts-first Zod** → validación de nodos/edges en los bordes.

### Qué hay que construir

1. **Modelo de datos de grafo**: pasar del flat `{ trigger, conditions[], actions[] }` a **nodos** (trigger / condition / branch / delay / action / connector) + **edges** serializados. Versionado del grafo.
2. **Triggers por-automatización** (hoy viven en la receta global, no editables).
3. **Scheduler durable** (Inngest/cron) para `absence`, delays, y nodos de espera.
4. **Nuevos trigger sources**: webhooks Tiendanube `order/created`/`order/paid` (ya suscritos, sin wirear), abandono de carrito, etc.
5. **UI de canvas**: React Flow (candidato), paleta de nodos, panel de config por nodo, test/dry-run, logs por nodo.
6. **Más conectores**.

### Tipos de nodo propuestos

- **Triggers:** evento de widget, evento de orden/carrito Tiendanube, schedule/cron, webhook entrante.
- **Lógica:** condición (filtro), branch/if-else, switch, delay/wait, merge.
- **Acciones:** email, WhatsApp, webhook out, activar cupón, toggle widget, mostrar/ocultar widget dinámicamente, tag/segmento de visitante, HTTP request genérico.
- **Conectores externos:** Slack, Google Sheets, Meta/Google Ads (audiencias), CRM, SMS, Zapier/n8n bridge.

### Riesgos/decisiones para el PM

- **¿Reemplazar recetas o coexistir?** Propuesta: recetas = **templates que generan un grafo pre-armado** editable en el canvas.
- **¿Ejecución en cliente o servidor?** Hoy todo server-side post-ingest. Delays/branches complejos necesitan scheduler.
- **Complejidad vs. ICP:** el comerciante Tiendanube promedio no es power-user de n8n. Equilibrar canvas potente con templates + modo simple.

---

## 8. Gaps / Deuda técnica conocida

- `absence` trigger y `activate_coupon` son stubs (faltan scheduler y scope de cupones).
- Webhooks de órdenes guardados pero no procesados.
- `StaticPreview` cubre 6/10 widgets.
- Drag-from-preview prometido, no implementado.
- Leads: tabla sin pipeline de ingestión.
- Sin dark mode pese a tokens listos.
- `/usage` es stub (límites de plan "fase F6").

## 9. Preguntas abiertas para el PM

1. ¿Cuál es el **objetivo de negocio #1** del próximo trimestre: amplitud de catálogo, conversión demostrable, o el canvas de automatizaciones como diferenciador?
2. ¿El canvas es **MVP ahora** o primero profundizamos widgets de conversión + métricas para tener un "antes/después"?
3. ¿Qué **3 conectores** dan más valor percibido para vender la visión?
4. ¿Recetas como templates-de-grafo (recomendado) o builder desde cero?
5. ¿Targeting/segmentación de visitante es parte del canvas (nodo "tag") o sistema aparte?
