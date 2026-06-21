# ADR 006 — Storefront Targeting & Platform Context

**Status:** Accepted  
**Date:** 2026-06-20  
**Context:** Competitor analysis of Nubea and Wigy storefront scripts

---

## Context

Analysis of two competing storefront widget systems revealed common patterns that NubeWidgets lacked:

1. **Nubea** — Each widget bundle contains an identical `window.LS` adapter (Tiendanube's storefront object) with DOM selectors, `ready()` polling, and a JSON-LD breadcrumb extractor for category handles. The adapter is duplicated across all 8 widget bundles.

2. **Wigy** — Unified `pageContext` assembled once at bootstrap. API returns targeting scope (`all | product | category`), and each widget evaluates it client-side when new product cards appear via `MutationObserver`.

NubeWidgets lacked: a single place to read `window.LS`, client-side targeting rules on blocks (server-side `PlacementRules` existed but only at load time), and grid observation for dynamic listing pages.

---

## Decisions

### 1. Platform context module lives inside `@nube/runtime`

**Decision:** Add `packages/runtime/src/platform/` with a `PlatformContext` interface and a concrete `createPlatformContext()` backed by Tiendanube's `window.LS`.

**Rationale:**
- The existing `@nube/tiendanube` package is for server-side OAuth, REST API, and webhooks — not browser/storefront concerns.
- Platform context is tightly coupled to the storefront runtime (same bundle). A separate package would add indirection with no benefit.
- The `PlatformContext` interface decouples callers from `window.LS`, making the runtime testable and future-proof (a different platform could supply a different implementation).

**JSON-LD category handles:** Tiendanube themes expose `BreadcrumbList` schema in `<script type="application/ld+json">`, even when they do not expose category ids on individual product card DOM nodes. The platform context extracts handles by traversing all `itemListElement` entries and deriving the last URL path segment. This is the same technique used by Nubea's product-stickers widget.

### 2. Client-side targeting is separate from server-side placement rules

**Decision:** Add `TargetingRule` (a discriminated union of `all | products | categories`) as an optional field on `RenderableBlock` and on the `placements` DB row. The storefront runtime evaluates it against a `PageContext` built from `PlatformContext`.

**This is complementary to (not a replacement for) `PlacementRules`:**

| Mechanism | Where evaluated | Data source | Use case |
|---|---|---|---|
| `PlacementRules.conditions` | Server (API request) | URL params (`product_id`, `categories`, `tags`) | Initial page load filtering |
| `TargetingRule` | Client (runtime) | `window.LS` + JSON-LD | Dynamic re-evaluation, category handles, grid observer |

**Why client-side targeting adds value:**
- Category handles are not URL params — they come from JSON-LD breadcrumbs parsed in the browser.
- When the grid observer triggers after AJAX filter updates, the runtime re-evaluates `TargetingRule` without a new API call.
- Backwards compatible: `targeting: undefined` is treated as `{ type: "all" }` — existing blocks without targeting always render.

**`undefined` vs `null`:** The DB column is nullable; the API omits the field when null (sparse response). The runtime treats both `undefined` and `null` as "no rule → render always."

### 3. Grid observer is bounded and opt-in

**Decision:** `createGridObserver()` wraps a `MutationObserver` on `document.body` with:
- A **250ms debounce** to avoid triggering on every individual node insertion.
- A **30-second lifetime** after which the observer disconnects automatically to prevent memory leaks on long sessions.
- The runtime only starts the observer when `response.location === "global"` (listing pages). PDP and cart blocks do not need it.

**Why MutationObserver:** Tiendanube themes that use infinite scroll or AJAX facet filters (very common in their ecosystem) inject new product cards into the DOM without a page navigation. MutationObserver is the minimal, no-dependency way to detect this. Nubea uses the same pattern (observed in `product-stickers-widget.min.js`).

**What the observer does NOT do yet:** Mount blocks on individual product cards. The current runtime mounts one `<nube-smart-block>` at an anchor selector. Per-card mounting (needed for badge/sticker-style widgets) is a future architecture concern. The observer today calls `mountBlocks()` which is idempotent for inline blocks and re-evaluates targeting for any new context.

---

## Consequences

### Positive
- `window.LS` access is centralized in one place — changes to Tiendanube's LS API require one fix.
- Client-side targeting unlocks category-handle-based filtering and dynamic PLP re-evaluation.
- The grid observer enables future badge/sticker widgets that react to infinite scroll.
- `PlatformContext` interface makes the runtime unit-testable (inject a mock context).

### Negative / Trade-offs
- `TargetingRule` and `PlacementRules.conditions` overlap conceptually — there are now two targeting layers. The rule of thumb: use `PlacementRules` for static page segmentation at load time; use `TargetingRule` for dynamic/client-side evaluation.
- The grid observer's 30s lifetime is a heuristic — pages with very long sessions and active infinite scroll grids may miss re-renders after the observer expires. Future: restart observer on `popstate` or implement configurable lifetime per block.

### Future work (out of scope for this ADR)
- **Server-side filtering by page context:** Pass category handles as query params to `/runtime/v1/config` so the server can filter blocks before they reach the client.
- **Per-card mounting:** A new `mountMode: "per-card"` in the registry entry + a card selector contract, enabling badge/sticker widgets that mount one `<nube-smart-block>` per product card.
- **Platform context in `@nube/sdk-runtime`:** The checkout SDK runtime also reads Tiendanube context (via `nube-sdk-types`). A shared `PlatformContext` abstraction could eventually cover both surfaces.
