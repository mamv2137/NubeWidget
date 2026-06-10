# Deploy a Vercel (dashboard + runtime + endpoints públicos)

El dashboard Next.js, el runtime del storefront (`/rt/*.js`) y los endpoints públicos
(`/runtime/v1/config`, `/ingest/v1/events`) se sirven todos desde el mismo deploy de Vercel.
URL estable → configurás Tiendanube una sola vez.

## 1. Crear el proyecto en Vercel

Desde la raíz del repo:

```bash
npm i -g vercel        # si no lo tenés
vercel login
vercel link            # vinculá/creá el proyecto
```

En la config del proyecto (UI o durante `vercel`):

- **Root Directory:** `apps/dashboard`
- **Framework Preset:** Next.js (se autodetecta)
- **Build Command / Install Command:** ya vienen de `apps/dashboard/vercel.json`
  (build compila `@nube/runtime` y luego `next build`).

> El monorepo pnpm se instala desde la raíz automáticamente; `packages/*` están disponibles
> en el build, por eso los bundles del runtime se generan en `public/rt/` durante el deploy.

## 2. Variables de entorno (Project → Settings → Environment Variables)

| Variable | Valor | Notas |
|---|---|---|
| `DATABASE_URL` | connection string de Supabase | **Usá el Transaction Pooler (puerto 6543)** para serverless. El cliente ya usa `prepare:false`. |
| `TOKEN_ENCRYPTION_KEY` | el mismo de local | Debe coincidir con el que cifró los tokens. |
| `TIENDANUBE_APP_ID` | tu app id | |
| `TIENDANUBE_CLIENT_SECRET` | tu secret | |
| `DEV_MOCK_STORE` | `true` | Mantiene el acceso sin OAuth (modo demo). Poné `false` para forzar OAuth real. |
| `DEV_MOCK_TN_STORE_ID` | `7827375` | La tienda que gestiona el dashboard mientras `DEV_MOCK_STORE=true`. |
| `APP_URL` | _(opcional)_ | Si lo omitís, se usa el dominio de producción de Vercel automáticamente. Setealo sólo si usás dominio propio. |

> `ingestUrl` y la URL del runtime se derivan del origin del request, así que **no** necesitás
> `RUNTIME_CDN_URL` en Vercel. Migraciones/seed se siguen corriendo desde local con la
> connection **directa (5432)**.

## 3. Deploy

```bash
vercel --prod
```

Quedás con `https://tu-app.vercel.app`.

## 4. Conectar Tiendanube (una sola vez)

- **Partners Portal → URLs**
  - Página de la aplicación: `https://tu-app.vercel.app`
  - URL para redirigir después de la instalación: `https://tu-app.vercel.app/api/auth/callback`
- **Storefront script** (loader): pegá en el tema, antes de `</body>`:
  ```html
  <script src="https://tu-app.vercel.app/rt/loader.js?store=7827375" async></script>
  ```
  (o registralo en la sección de Scripts del Partners Portal cuando esté disponible).

## 5. Verificar

```bash
SMOKE_BASE=https://tu-app.vercel.app pnpm smoke
```

Debe dar `ALL PASS`. Después entrá a una PDP de tu tienda y el bloque activo debería renderizar
y registrar eventos (visibles en la tarjeta de métricas del editor).

## Pasar a "modo real" (producción de verdad)

1. `DEV_MOCK_STORE=false` → el dashboard exige sesión OAuth.
2. Instalá la app desde Tiendanube (el callback ya apunta a `/api/auth/callback`).
3. Los webhooks (`app/uninstalled`, `order/*`) ya se suscriben en el install.
