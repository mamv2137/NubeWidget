# POC — Cross-sell + sesión con Nube SDK (Etapa 2)

De-risking de la Etapa 2. Valida, contra el **Nube SDK real**, las dos capacidades que necesitamos:

1. **Add-to-cart real** vía el event bus del carrito → `cart:add` (por `variant_id`) + `cart:add:success` / `cart:add:fail`.
2. **Sesión del cliente** → `nube.getState().customer.contact.{email,phone,name,accepts_marketing}` + evento `customer:update`. Esta es la fuente de datos para el back-in-stock "Avísame" sin pedir input.

El código está en `src/main.tsx`.

## Estado de la verificación

- ✅ **Compila y typechequea** contra los paquetes reales (`@tiendanube/nube-sdk-jsx`, `@tiendanube/nube-sdk-types`): `npx tsc --noEmit` y `npm run build` (→ `dist/main.min.js`, ~4.9 KB ESM).
- ⚠️ **Falta la validación on-store**: que `cart:add` agregue de verdad y que `customer` traiga datos solo se confirma desplegando la app en una tienda real (Partners Portal) y abriendo el checkout. Eso no se puede hacer desde el repo.

## Hallazgos clave (lo que de-riesga la Etapa 2)

- **Es OTRO modelo de entrega.** La app Nube SDK corre en un **Web Worker** y pinta UI con **componentes JSX del SDK** vía `nube.render(slot, <JSX/>)` — **no** DOM crudo. Nuestro `@nube/runtime` actual (Web Components vanilla inyectados por `<script>`) **no** puede llamar `cart:add` ni leer `customer`: esos APIs solo existen dentro del worker del SDK.
- **Storefront/PDP = solo theme _Patagonia_.** En storefront (PDP/cart) el Nube SDK solo está soportado en el theme **Patagonia**; en otros themes hay que seguir con el **modelo legacy** (nuestro runtime). En **checkout** el SDK está disponible ampliamente — por eso el POC monta en un slot de checkout (`before_main_content`) para ser theme-agnóstico.
- **Implicancia para nuestros objetivos:**
  - *Cross-sell add-to-cart en PDP* → SDK solo si la tienda usa Patagonia; si no, queda en el runtime actual (carrito clásico) o se ofrece como **cross-sell de checkout** (upsell) con el SDK.
  - *Back-in-stock "Avísame con sesión"* → la sesión del cliente (`customer.contact`) viene del SDK; disponible limpio en checkout y en PDP-Patagonia.
- **Homologación:** desde **2026-06-05** el Nube SDK es **obligatorio en homologación** (no aprueban requests sin validación SDK).

## Cómo correrlo

```bash
cd poc/nube-sdk-cross-sell
npm install
npm run build      # → dist/main.min.js
npx tsc --noEmit   # typecheck contra los tipos reales del SDK
```

> Es standalone (fuera de los globs del pnpm workspace) para no tocar el lockfile del monorepo.

## Cómo validarlo en una tienda real

1. Crear la app en el [Partners Portal](https://partners.nuvemshop.com.br/).
2. Publicar `dist/main.min.js` como script de la app (Nube SDK).
3. Instalarla en una tienda de prueba y abrir el **checkout** (o el PDP si la tienda usa Patagonia).
4. Reemplazar `CROSS_SELL.variantId` por un `variant_id` real de esa tienda.

## API usado (verificado, junio 2026)

```ts
// add to cart
nube.send("cart:add", () => ({ cart: { items: [{ variant_id: 123, quantity: 1 }] } }));
nube.on("cart:add:success", ({ cart }) => { /* ... */ });
nube.on("cart:add:fail", ({ cart }) => { /* ... */ });

// customer/session
const c = nube.getState().customer;          // Nullable<Customer>
c?.contact.email; c?.contact.phone; c?.contact.accepts_marketing;
nube.on("customer:update", (state) => { /* ... */ });

// render UI into a slot (Web Worker → JSX del SDK, no DOM)
nube.render("before_main_content", <Box>…</Box>);
```

Fuentes: doc oficial del Nube SDK (`github.com/TiendaNube/nube-sdk`, `packages/doc/docs/{events,state,ui-slots}.md`) y DevHub Nuvemshop.
