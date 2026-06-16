import { Box, Button, Fragment, Text } from "@tiendanube/nube-sdk-jsx";
import type { NubeSDK, NubeSDKState } from "@tiendanube/nube-sdk-types";
import type { CrossSellConfig, SdkBlock, SdkProduct } from "./types";

const SLOT = "before_main_content";

function firstVariantId(p: SdkProduct): number | null {
  const first = p.variants?.[0];
  if (!first?.id) return null;
  const n = parseInt(first.id, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function mountCrossSell(nube: NubeSDK, block: SdkBlock) {
  const cfg = block.config as CrossSellConfig;
  const products = cfg.products ?? [];
  const added = new Set<string>();
  let hasError = false;

  function productRow(p: SdkProduct) {
    const vid = firstVariantId(p);
    const isAdded = added.has(p.id);
    const soldOut = p.inStock === false;

    return (
      <Box key={p.id} direction="row" justifyContent="space-between" alignItems="center" gap="12px">
        <Box direction="col" gap="2px">
          <Text modifiers={["bold"]}>{p.title ?? p.id}</Text>
          {p.price
            ? <Box direction="row" gap="8px" alignItems="center">
                <Text>{p.price}</Text>
                {p.oldPrice ? <Text color="#999">{p.oldPrice}</Text> : <Fragment />}
              </Box>
            : <Fragment />}
          {soldOut ? <Text color="#999" modifiers={["uppercase"]}>Sin stock</Text> : <Fragment />}
        </Box>
        {soldOut
          ? <Button variant="secondary" onClick={() => {}}>Avísame</Button>
          : <Button
              variant={isAdded ? "secondary" : "primary"}
              disabled={vid === null || isAdded}
              onClick={() => {
                if (!vid || isAdded) return;
                hasError = false;
                nube.send("cart:add", () => ({
                  cart: { items: [{ variant_id: vid, quantity: 1 }] },
                }));
              }}
            >
              {isAdded ? "✓ Agregado" : cfg.ctaText ?? "Agregar"}
            </Button>}
      </Box>
    );
  }

  const view = (_state: NubeSDKState) => (
    <Box direction="col" gap="14px" padding="16px">
      {cfg.eyebrow
        ? <Text color="#888" modifiers={["uppercase", "bold"]}>{cfg.eyebrow}</Text>
        : <Fragment />}
      <Text heading={3}>{cfg.title ?? "Sumá a tu compra"}</Text>
      <Fragment>{products.map((p) => productRow(p))}</Fragment>
      {hasError
        ? <Text color="#c0392b">No se pudo agregar. Intentá de nuevo.</Text>
        : <Fragment />}
    </Box>
  );

  const rerender = () => nube.render(SLOT, view(nube.getState()));
  rerender();

  nube.on("cart:add:success", () => {
    hasError = false;
    rerender();
  });
  nube.on("cart:add:fail", () => {
    hasError = true;
    rerender();
  });
  nube.on("cart:update", (state) => {
    const cartProductIds = new Set(state.cart.items.map((i) => String(i.product_id)));
    products.forEach((p) => { if (cartProductIds.has(p.id)) added.add(p.id); });
    rerender();
  });
  nube.on("customer:update", () => rerender());
}
