# Auditoría de UI/UX — NubeWidgets

> Evaluación de toda la UI del dashboard hecha sobre el entorno real (`localhost:3000`) + recomendaciones de la skill **ui-ux-pro-max** (design intelligence). Junio 2026.
> Complementa a [`product-brief.md`](./product-brief.md).

## 0. Metodología

- **Auditoría visual** de las 5 rutas principales con capturas reales: `/blocks`, `/blocks/new`, `/metrics`, `/automations`, editor de widget (tabs Contenido y Estilo).
- **Design intelligence** vía `ui-ux-pro-max --design-system` para producto "SaaS / e-commerce / dashboard de conversión".
- **Checklist** contra las 10 categorías de prioridad (Accesibilidad → Datos).

---

## 1. Sistema de Diseño recomendado (ui-ux-pro-max)

Resultado para el perfil **"SaaS e-commerce dashboard, herramienta de conversión, profesional y limpia"**:

### Estilo
- **Dashboard / app:** **Swiss Modernism 2.0** (grilla estricta de 12 columnas, espaciado matemático base 8px, jerarquía clara, un solo acento) combinado con **Flat Design** (sin sombras pesadas, transiciones 150–200ms). Para la sección de métricas: patrón **Executive Dashboard** (KPIs grandes 4–6 máx, sparklines, semáforo de estado).
- **Landing:** patrón **Hero + Social Proof + CTA** / **Trust & Authority** (azul confianza, acento solo en CTA).

### Paleta (tokens semánticos — SaaS general, WCAG-safe)

| Rol | Hex | Uso |
|---|---|---|
| Primary (Trust Blue) | `#2563EB` | Acciones primarias, links, acento de marca |
| Primary hover | `#1D4ED8` | Estado hover del primario |
| CTA / Accent | `#EA580C` | **Solo** el CTA principal de conversión (contraste WCAG ≥3:1) |
| Background | `#F8FAFC` | Fondo de la app |
| Surface / Card | `#FFFFFF` | Tarjetas |
| Foreground | `#1E293B` | Texto principal |
| Muted foreground | `#64748B` | Texto secundario |
| Border | `#E2E8F0` | Bordes/divisores |
| Success | `#22C55E` | Estado "Activo", KPIs positivos |
| Warning | `#F59E0B` | Estado "Pausado" |
| Destructive | `#DC2626` | Eliminar, errores, estado "Eliminado" |

> **Nota:** el dashboard hoy usa una base **neutra** (primary ≈ negro `oklch(0.205 0 0)`), sin color de marca. **Recomendación:** introducir `#2563EB` como `--primary` y reservar `#EA580C` para el CTA de conversión. El editor ya usa `#2563eb` como acento por defecto de los widgets → unificar con la marca cierra el círculo visual entre dashboard y storefront.

### Tipografía
- Sugerida: **Rubik** (títulos) + **Nunito Sans** (cuerpo) — mood e-commerce/retail. Alternativa segura para SaaS: **Inter** (títulos y cuerpo) por neutralidad y métricas tabulares.
- Hoy: **fuente del sistema** (sin `next/font`). **Recomendación:** cargar Inter o Rubik vía `next/font` con `display: swap` (mejora percepción + evita CLS).

### Anti-patrones a evitar
- Diseño estático sin micro-interacciones, mal mobile, emojis como íconos (usar Lucide — ya es dependencia).

---

## 2. Auditoría por pantalla

### 2.1 `/blocks` — Lista de widgets
**Estado:** limpio y funcional. Cards con título, definición, switch Activo, Editar, Eliminar. Badge verde "Activo".

**Problemas:**
- **Sin empty state real**: si no hay widgets, no hay onboarding guiado.
- **Densidad baja**: cards grandes con mucho aire; en >6 widgets se vuelve scroll largo sin filtros/orden.
- **Badge + switch redundantes**: el badge "Activo" y el switch "Activo" dicen lo mismo y compiten.
- **Sin categorización ni búsqueda** (consistente con el catálogo plano).
- **`Eliminar` sin confirmación visible** (riesgo: acción destructiva directa → violar `confirmation-dialogs`).

**Mejoras (prioridad):**
1. Confirmación antes de eliminar (dialog) + toast con "Deshacer" (`undo-support`).
2. Filtros por estado/objetivo + búsqueda cuando hay muchos.
3. Diferenciar badge (estado real publicado) de switch (acción) o fusionarlos.
4. Empty state con CTA "Crear tu primer widget".

### 2.2 `/blocks/new` — Catálogo
**Estado:** grilla de 10 widgets con thumbnail + nombre + descripción.

**Problema crítico detectado en captura:** los **4 widgets nuevos** (Favoritos, FAQ Accordion, Tabs de contenido, Imagen + Texto) muestran **thumbnail vacío** (solo una barra gris) mientras los 6 originales tienen preview rico. Esto se ve barato y rompe la consistencia → confirma el gap de `StaticPreview` (cubre 6/10).

**Mejoras (prioridad):**
1. **Completar los 4 previews faltantes** (o reemplazar `StaticPreview` por mini-`RuntimePreview`/imagen estática por widget). Alto impacto visual, bajo esfuerzo.
2. **Categorizar el catálogo** por objetivo: *Vender más · Capturar contactos · Generar confianza · Informar*. Tabs o secciones con encabezado.
3. **Badge de objetivo/impacto** por card ("Conversión", "Contenido") para guiar la elección.
4. Hover state con elevación sutil (hoy las cards parecen estáticas).

### 2.3 `/metrics` — Métricas
**Estado:** el mejor trabajado. 4 KPIs (Vistas, Clics, Carritos asistidos, CTR global), gráfico de área 30 días (Recharts), tabla por widget con badges de estado (Activo/Eliminado) y CTR coloreado. Cumple el patrón Executive Dashboard.

**Problemas:**
- **Bug de datos visible:** un widget eliminado muestra **CTR 150%** (clics > vistas). Hay que clamప‌ear o explicar (datos parciales tras borrado).
- **Gráfico mayormente vacío**: mucho espacio en blanco con datos esparcidos; sin estado "pocos datos".
- **Sin selector de rango** (fijo 30 días) ni granularidad (día/semana) → viola `time-scale-clarity`.
- **Tabla sin orden interactivo** (`sortable-table`) ni export (`export-option`).
- **IDs crudos** (`052b0965…`) para widgets borrados: poco legibles.
- **Leyenda del chart** ok, pero sin toggle de series (`legend-interactive`).

**Mejoras (prioridad):**
1. Clampear CTR a 100% o mostrar "—" cuando los datos son inconsistentes por borrado.
2. Selector de rango (7/30/90 días) + granularidad.
3. Orden por columna en la tabla; tooltips ya presentes en el chart.
4. Empty/low-data state explícito en el gráfico.

### 2.4 `/automations` — Automatizaciones
**Estado:** 5 recetas como cards con botón "Activar". Secciones "Activas (0)" e "Historial de ejecuciones (vacío)".

**Problemas:**
- **No hay edición de parámetros** ni vista de qué hace exactamente cada receta (trigger→acción) → caja negra.
- **Botón "Activar" como única acción**: no transmite el potencial (es el futuro canvas).
- **Estado vacío pobre**: "Ninguna activa todavía" / "Sin ejecuciones aún" sin guía.
- Es la pantalla con **mayor brecha entre visión y realidad** (el brief apunta a canvas tipo n8n).

**Mejoras (prioridad):**
1. Mostrar en cada card el **flujo** ("Cuando… → Entonces…") con íconos de trigger y acción.
2. Estado vacío con ejemplo/recomendación según los widgets activos.
3. Preparar el terreno para el **canvas de grafos** (ver brief §7): recetas como *templates* que generan un grafo editable.

### 2.5 Editor de widget (`/blocks/:id`)
**Estado:** dos paneles — izq: tabs **Contenido / Estilo / Elementos / Ubicación** + formulario; der: **preview runtime real** con switcher (Aislado/Contexto PDP, 375/768/1280, Modal abierto, Pantalla completa). Debajo: métricas del widget.

**Tab Estilo:** selector de variante + color pickers con input hex, tipografía, peso, radius, espaciado, sombra, animación. Acento por defecto `#2563eb`.

**Problemas:**
- **Error intermitente** al cargar (`getaddrinfo ENOTFOUND …supabase.co`) → un fallo de fetch server-side tira **toda la página** sin error boundary amigable. Necesita `error.tsx` + retry (`error-recovery`, `error-state-chart`).
- **Densidad alta**: panel izq + preview compiten; en laptces chicas el preview queda angosto.
- **Sin estado de guardado claro**: botón "Guardar" + toggle "Publicar"; falta feedback de "guardado/cambios sin guardar" (`submit-feedback`, `form-autosave`).
- **Drag-from-preview prometido pero ausente** (copy lo menciona).
- Mezcla de tokens (`var(--*)` vs Tailwind) → inconsistencia de mantenimiento.

**Mejoras (prioridad):**
1. `error.tsx` por ruta con mensaje claro + "Reintentar" (no pantalla de stack trace).
2. Indicador de cambios sin guardar + confirmación al salir (`sheet-dismiss-confirm`).
3. Layout responsivo del editor: colapsar panel o tabs en pantallas chicas; preview con min-width.
4. Color picker nativo como field-kind (hoy es input hex de texto).

---

## 3. Hallazgos transversales (todas las pantallas)

| # | Hallazgo | Categoría ui-ux-pro-max | Prioridad |
|---|---|---|---|
| 1 | Sin **color de marca**: todo neutro gris/negro, percepción "wireframe" | Style Selection | Alta |
| 2 | Previews faltantes en catálogo (4/10) | Consistency | Alta |
| 3 | Acción destructiva (Eliminar) sin confirmación | Forms & Feedback | Alta |
| 4 | Error de fetch tira la página entera (sin error boundary) | Error recovery | Alta |
| 5 | Sin dark mode pese a tokens listos | Dark mode pairing | Media |
| 6 | Sin fuente cargada con `next/font` (CLS/percepción) | Performance / Typography | Media |
| 7 | CTR 150% (datos inconsistentes) | Charts & Data | Media |
| 8 | Estados vacíos pobres (automations, métricas) | Empty states | Media |
| 9 | Sin búsqueda/filtros/orden en listas | Navigation | Media |
| 10 | Sin breadcrumb profundo ni búsqueda global | Navigation | Baja |

### Lo que ya está bien
- Navegación lateral consistente, breadcrumb, botón "Salir" separado (cumple `destructive-nav-separation`).
- `aria-label` en íconos (switch "Activo", "Eliminar widget", "Contraer barra lateral").
- Íconos vectoriales (Lucide), no emojis.
- Métricas con patrón Executive Dashboard correcto.
- Preview runtime real en el editor (diferencial fuerte).
- Tokens shadcn en oklch (base sólida para sumar marca + dark mode).

---

## 4. Roadmap de UI sugerido (orden de impacto/esfuerzo)

**Quick wins (alto impacto, bajo esfuerzo):**
1. Introducir color de marca (`#2563EB` primary, `#EA580C` CTA) en los tokens.
2. Completar los 4 previews del catálogo.
3. Confirmación + undo al eliminar.
4. `error.tsx` amigable en el editor.
5. Cargar Inter/Rubik con `next/font`.

**Medio plazo:**
6. Categorizar catálogo por objetivo + filtros/búsqueda en listas.
7. Selector de rango + orden de tabla en métricas; clamp CTR.
8. Dark mode (toggle + verificación de contraste).
9. Estados vacíos guiados en todas las pantallas.

**Estratégico (ver brief):**
10. Landing page de marketing (entregada en este sprint).
11. Canvas de automatizaciones tipo n8n.
12. Onboarding por objetivo ("¿Qué querés lograr?").

---

## 5. Landing Page (entregada)

Se rediseñó `/` (antes: panel de conexión simple) como **landing de marketing** siguiendo el patrón **Hero + Social Proof + Features + How-it-works + CTA**, con la paleta de marca recomendada, manteniendo la lógica: sesión activa → redirect a `/blocks`; sin sesión → landing con CTA "Conectar con Tiendanube". Cumple checklist CRÍTICO de ui-ux-pro-max (contraste, focus states, touch targets ≥44px, `prefers-reduced-motion`, responsive 375/768/1024/1440, sin emojis como íconos).

### Capturas de la auditoría
Las capturas de referencia se guardaron en `/Users/mauro/audit-0*.png` (lista, catálogo, métricas, automatizaciones, editor).
