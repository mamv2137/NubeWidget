# NubeWidgets — CLAUDE.md

Guía para agentes trabajando en este repo. Español-first (producto para **Tiendanube/Nuvemshop**, LATAM).

## Qué es

SaaS embebido que permite a comerciantes de Tiendanube **insertar widgets de conversión** en su storefront (product page, cart, checkout, global) **sin tocar el theme**, **medir cada interacción** y **disparar automatizaciones**. Diferenciador: el loop completo **widget → datos → automatización**, y widgets que **adoptan automáticamente la identidad visual de la tienda** (colores/tipografía) vía el style cascade.

Contexto de producto completo en `docs/product-brief.md`.

## Monorepo (pnpm + turbo)

```
apps/
  dashboard/         Next.js 15 (App Router, React 19). Panel embebido + API + runtime/ingest endpoints.
packages/
  blocks/            Catálogo "registry" de widgets: 1 archivo de definición por widget (data pura + Zod, sin React/DOM).
  runtime/           Runtime de storefront: bundles IIFE (loader.js + runtime.js) vía esbuild. Renderers de cada widget.
  contracts/         Única superficie de contratos compartidos (Zod). Dashboard/runtime/workflow importan SOLO de acá.
  style-kernel/      Cascade de tokens de estilo: resolve-theme / element / hover / animation (el "adopta la identidad").
  tiendanube/        OAuth, cliente REST, helpers de webhooks, cripto de tokens.
  workflow/          Motor de automatizaciones basado en recipes declarativas (specs, sin código por recipe).
  db/                Drizzle schema + cliente tenant-aware (ver Base de datos).
  sdk-runtime/       Nube SDK Web Worker runtime para bloques de checkout (Etapa 2 — ver docs/adr y poc/).
  observability/     Logger estructurado mínimo, zero-dep (corre en Node y en el runtime).
```

**Arquitectura clave — "registry-driven":** agregar un widget = 1 definición (`@nube/blocks`) + 1 renderer (`@nube/runtime`). El dashboard renderiza el form de configuración genéricamente desde los `contentFields` de la definición; no se toca el editor. Ver `docs/widget-authoring.md`.

## Stack

Next.js 15 · React 19 · **Tailwind v4** (tokens en `apps/dashboard/app/globals.css`) · **shadcn/ui** (Radix + cva + lucide) · Drizzle ORM · postgres.js · **Neon** (Postgres) · Zod (contracts-first) · Inngest (workflow) · Auth: OAuth Tiendanube + cookie HMAC.

## Comandos

Desde la raíz:
```bash
pnpm dev                       # turbo dev (buildea el runtime primero vía predev)
pnpm build                     # turbo build
pnpm typecheck                 # turbo typecheck (corré esto tras cambios)
pnpm lint / pnpm test
pnpm --filter dashboard dev    # solo el dashboard (Next dev, :3000)
```
Base de datos (`@nube/db`):
```bash
pnpm --filter @nube/db generate     # drizzle-kit: genera migraciones desde el schema
pnpm --filter @nube/db migrate:run  # aplica migraciones (tsx src/migrate.ts; maneja enums fuera de tx)
pnpm --filter @nube/db seed         # seed: planes, recipes y block_definitions
pnpm --filter @nube/db link-store   # linkea una tienda TN real a la sesión dev
```

⚠️ **Agregar un widget nuevo requiere re-seed** (`pnpm --filter @nube/db seed`), si no la creación de instancias falla por FK a `block_definitions`.

## Base de datos (importante)

**Provider = Neon** (migrado desde Supabase el 2026-07-04; Supabase se auto-pausaba y causaba `CONNECT_TIMEOUT`). Neon auto-resume al conectar. **Supabase quedó redundante.**

- **Factory de proveedor** en `packages/db/src/connection.ts` (Strategy/Factory). Elige driver/TLS/pooling por `DB_PROVIDER` o inferido del host (`localhost`→local, `*.neon.tech`→neon, else supabase). Consumido por `client.ts` (pool runtime) y `migrate.ts`. Cambiar de proveedor = cambiar `DATABASE_URL`; los consumers de `@nube/db` no cambian.
- **Aislamiento multi-tenant vía RLS + GUCs transaction-local.** SIEMPRE scopeá queries de tenant con uno de:
  - `withStore(storeId, tx => …)` — setea `app.store_id` (RLS aplica) para operaciones de una tienda autenticada.
  - `withSystem(tx => …)` — setea `app.is_system='on'` (bypass cross-tenant). SOLO para provisioning OAuth, resolver store desde webhook, e ingestión de eventos.
  - Nunca consultes tablas de tenant sin `withStore`/`withSystem` o filtro explícito por `store_id`.
- ⚠️ **Regla de oro del factory:** los GUCs son transaction-local (`set_config(..., true)`) → cualquier estrategia DEBE preservar transacciones. `postgres.js` sobre TCP (incl. pooler de Neon) lo cumple. **Nunca uses el driver `neon-http`** (no sostiene transacción → rompería el aislamiento en silencio). Para edge runtime, usar `neon-serverless` (WebSocket Pool).

## Auth / sesión / provisioning

- Install: OAuth de Tiendanube → `provisionStoreFromCode()` (`apps/dashboard/src/lib/provisioning.ts`) intercambia el code, cifra el token (`access_token_enc`), sincroniza identidad de la tienda (`name`/`domain`/`locale`/`currency` vía `GET /store`, best-effort) y suscribe webhooks (best-effort).
- Sesión: cookie `nw_store` firmada con HMAC (`apps/dashboard/src/lib/session.ts`). En dev, sin sesión real, cae a un "Dev Store" mockeado (`DEV_MOCK_STORE`, requiere DB).
- Páginas de tenant: `requireStorePage()`. Páginas públicas (landing): envolver `getStoreSession()` en `.catch(() => null)` — nunca deben tirar 500 por la sesión/DB.

## Env

Copiar `.env.example` → `.env.local` (raíz; lo leen dashboard y tooling de db). Claves: `DATABASE_URL`, `DB_PROVIDER` (opcional), `TIENDANUBE_APP_ID`/`CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY` (32-byte base64), `RUNTIME_CDN_URL`, `INNGEST_*`, `RESEND_API_KEY`.

## Trabajo en curso

- **Landing v2** (rediseño marketing, minimal/verde) en preview en `/landing` (`apps/dashboard/app/landing/`). Hero listo; bloques 2-8 pendientes. Cuando esté completa reemplaza a `/` (`app/page.tsx`). Tokens verdes + fuentes (Bricolage Grotesque + Inter) scopeados al subárbol `/landing`, no afectan al dashboard.

## Convenciones y gotchas

- Corré `pnpm typecheck` tras cambios. El repo usa `noUncheckedIndexedAccess` (acceso a array = posible `undefined`).
- El shell del entorno es **zsh**: no hace word-splitting de variables sin comillas → usá `while read` para iterar listas en scripts.
- **Neon auto-suspende** por inactividad; el primer hit tras suspensión tiene cold start (~1-2s). En scripts psql/pg, agregá `connect_timeout`.
- Herramientas pg nativas: `brew install libpq` → binarios en `/opt/homebrew/opt/libpq/bin/` (no symlinkeados al PATH por default).

## Docs

- `docs/product-brief.md` — visión, inventario de widgets, roadmap.
- `docs/widget-authoring.md` — cómo agregar un widget.
- `docs/ui-audit.md` — decisiones de UI/paleta del dashboard.
- `docs/DEPLOY.md` — despliegue. · `docs/adr/` — decisiones de arquitectura.
