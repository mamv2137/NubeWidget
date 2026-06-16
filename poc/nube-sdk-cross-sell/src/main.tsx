import { Box, Button, Text } from "@tiendanube/nube-sdk-jsx";
import type { NubeSDK, NubeSDKState } from "@tiendanube/nube-sdk-types";

/**
 * POC — validates the two Etapa-2 capabilities against the REAL Nube SDK:
 *   1. Add to cart via the Cart API event bus  → `cart:add` (by variant_id) + cart:add:success/fail
 *   2. Customer session awareness               → state.customer.contact.{email,phone} (+ customer:update)
 *
 * The SDK runs in a Web Worker and renders via `nube.render(slot, <JSX/>)` — NOT raw DOM. UI uses
 * @tiendanube/nube-sdk-jsx components, never HTML. This is a different delivery model than our
 * current vanilla-DOM `@nube/runtime`.
 *
 * Placement note: storefront/PDP slots only exist on the Patagonia theme; broadly-available slots
 * today are at checkout (see README). We render into a checkout slot to keep the POC theme-agnostic.
 */

const SLOT = "before_main_content";

// TODO(real store): use a real variant_id. Our bundle-cross-sell config already captures the
// product's variants (Talle/Color) in the dashboard — that id would feed this payload.
const CROSS_SELL = { variantId: 0, name: "Pañuelo de seda estampado", price: "$ 7.500" };

export function App(nube: NubeSDK) {
  let status: "idle" | "added" | "error" = "idle";

  const view = (state: NubeSDKState) => {
    const contact = state.customer?.contact;
    const reachAt = contact?.email ?? contact?.phone ?? null;
    // accepts_marketing → consent we can reuse for the back-in-stock "Avísame" without re-asking.
    const sessionMsg = reachAt
      ? `Sesión detectada · te avisaríamos a ${reachAt}`
      : "Sin sesión · pediríamos email/teléfono";
    const sessionColor = reachAt ? "#1f9d55" : "#999999";
    const statusMsg = status === "error" ? "No se pudo agregar. Probá de nuevo." : "";

    return (
      <Box direction="col" gap="10px" padding="16px" background="#ffffff" borderRadius="14px">
        <Text heading={3}>Sumá a tu compra</Text>

        <Box direction="row" justifyContent="space-between" alignItems="center" gap="12px">
          <Box direction="col" gap="2px">
            <Text>{CROSS_SELL.name}</Text>
            <Text color="#666666">{CROSS_SELL.price}</Text>
          </Box>
          <Button
            variant="primary"
            onClick={() => {
              // Real add-to-cart through the SDK event bus.
              nube.send("cart:add", () => ({
                cart: { items: [{ variant_id: CROSS_SELL.variantId, quantity: 1 }] },
              }));
            }}
          >
            {status === "added" ? "✓ Agregado" : "Agregar"}
          </Button>
        </Box>

        <Text color="#c0392b">{statusMsg}</Text>

        {/* Session awareness — the data source for the back-in-stock "Avísame" without an input. */}
        <Text color={sessionColor}>{sessionMsg}</Text>
      </Box>
    );
  };

  const rerender = () => nube.render(SLOT, view(nube.getState()));

  rerender();
  nube.on("cart:add:success", () => {
    status = "added";
    rerender();
  });
  nube.on("cart:add:fail", () => {
    status = "error";
    rerender();
  });
  nube.on("customer:update", () => rerender());
  nube.on("cart:update", () => rerender());
}
