import { Box, Button, Fragment, Image, Select, Text } from "@tiendanube/nube-sdk-jsx";
import type { NubeSDK, NubeSDKState, UISlot } from "@tiendanube/nube-sdk-types";
import {
  resolveTheme, resolveElementStyle,
  type SdkBlock, type SdkProduct, type CrossSellConfig, type ResolvedTheme, type SdkElementStyles,
} from "./types";

const DEFAULT_SLOT = "before_main_content";

function firstVariantId(p: SdkProduct): number | null {
  const first = p.variants?.[0];
  if (!first?.id) return null;
  const n = parseInt(first.id, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function fmtPrice(raw: string | undefined): string {
  if (!raw) return "";
  const n = parseFloat(raw);
  if (isNaN(n)) return raw;
  return "$ " + Math.round(n).toLocaleString("es-AR");
}

export function mountCrossSell(nube: NubeSDK, block: SdkBlock) {
  const cfg = block.config as CrossSellConfig;
  const products = cfg.products ?? [];
  const slot = (block.anchor ?? DEFAULT_SLOT) as UISlot;
  const th = resolveTheme(block.theme);
  const el = block.element_styles as SdkElementStyles | undefined;

  const added = new Set<string>();
  const selectedVariants = new Map<string, string>(
    products.map((p) => [p.id, p.variants?.[0]?.id ?? ""])
  );
  let hasError = false;

  function resolveVariantId(p: SdkProduct): number | null {
    const vid = selectedVariants.get(p.id) || p.variants?.[0]?.id;
    if (!vid) return null;
    const n = parseInt(vid, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function productRow(p: SdkProduct, t: ResolvedTheme) {
    const vid = resolveVariantId(p);
    const isAdded = added.has(p.id);
    const soldOut = p.inStock === false;
    const hasVariants = p.variants && p.variants.length > 1;
    const currentVariantId = selectedVariants.get(p.id) ?? p.variants?.[0]?.id ?? "";

    // Layer 3 defaults for this element, then layer 4 overrides win
    const cardStyle = resolveElementStyle("card", el, { backgroundColor: t.surface }, t);
    const addBtnStyle = resolveElementStyle("add-btn", el, {
      backgroundColor: isAdded ? t.muted : t.accent,
      color: t.accentText,
      borderColor: isAdded ? t.muted : t.accent,
    }, t);

    return (
      <Box
        key={p.id}
        direction="row"
        alignItems="center"
        gap="12px"
        padding={t.spaceSm}
        background={cardStyle.backgroundColor ?? t.surface}
        borderRadius={t.radiusSm}
      >
        {p.image
          ? <Image src={p.image} alt={p.title ?? ""} width="60px" height="60px" />
          : <Box width="60px" height="60px" background={t.border} borderRadius={t.radiusSm}><Text color="transparent"> </Text></Box>}

        <Box direction="col" gap="4px">
          <Text color={t.text} modifiers={["bold"]}>{p.title ?? p.id}</Text>
          <Box direction="row" gap="8px" alignItems="center">
            {p.price ? <Text color={t.text}>{fmtPrice(p.price)}</Text> : <Fragment />}
            {p.oldPrice ? <Text color={t.muted}>{fmtPrice(p.oldPrice)}</Text> : <Fragment />}
          </Box>
          {soldOut ? <Text color={t.muted} modifiers={["uppercase"]}>Sin stock</Text> : <Fragment />}
          {hasVariants && !soldOut
            ? <Select
                name={`variant-${p.id}`}
                label=""
                value={currentVariantId}
                options={(p.variants ?? []).map((v) => ({ label: v.label, value: v.id }))}
                onChange={({ value }) => {
                  if (value) selectedVariants.set(p.id, value);
                  rerender();
                }}
              />
            : <Fragment />}
        </Box>

        <Box><Text color="transparent"> </Text></Box>

        {soldOut
          ? <Button
              variant="secondary"
              style={{ borderColor: t.accent, color: t.accent }}
              onClick={() => {}}
            >Avísame</Button>
          : <Button
              variant="primary"
              disabled={vid === null || isAdded}
              style={addBtnStyle}
              onClick={() => {
                if (!vid || isAdded) return;
                hasError = false;
                nube.send("cart:add", () => ({
                  cart: { items: [{ variant_id: vid, quantity: 1 }] },
                }));
              }}
            >
              {isAdded ? "✓" : "+"}
            </Button>}
      </Box>
    );
  }

  const view = (_state: NubeSDKState) => {
    // Resolve all editable elements (layer 3 defaults + layer 4 overrides)
    const containerStyle = resolveElementStyle("container", el, { backgroundColor: th.bg }, th);
    const eyebrowStyle  = resolveElementStyle("eyebrow",   el, { color: th.muted }, th);
    const titleStyle    = resolveElementStyle("title",     el, { color: th.text }, th);
    const discountStyle = resolveElementStyle("discount",  el, { backgroundColor: th.accent, color: th.accentText }, th);
    const ctaStyle      = resolveElementStyle("cta",       el, { backgroundColor: th.accent, color: th.accentText, borderColor: th.accent }, th);

    return (
      <Box
        direction="col"
        gap="10px"
        padding={th.space}
        background={containerStyle.backgroundColor ?? th.bg}
        borderRadius={th.radius}
      >
        {/* Header: eyebrow + discount chip */}
        <Box direction="row" justifyContent="space-between" alignItems="center">
          {cfg.eyebrow
            ? <Text
                color={eyebrowStyle.color ?? th.muted}
                modifiers={["uppercase", "bold"]}
                style={eyebrowStyle}
              >{cfg.eyebrow}</Text>
            : <Text color="transparent"> </Text>}
          {cfg.discountLabel
            ? <Box
                background={discountStyle.backgroundColor ?? th.accent}
                borderRadius={th.radiusSm}
                padding="4px"
                style={discountStyle}
              >
                <Text color={discountStyle.color ?? th.accentText} modifiers={["bold"]}>
                  {cfg.discountLabel}
                </Text>
              </Box>
            : <Fragment />}
        </Box>

        <Text
          heading={3}
          color={titleStyle.color ?? th.text}
          style={titleStyle}
        >{cfg.title ?? "Sumá a tu compra"}</Text>

        <Box direction="col" gap="8px">
          <Fragment>{products.map((p) => productRow(p, th))}</Fragment>
        </Box>

        {hasError
          ? <Text color="#c0392b">No se pudo agregar. Intentá de nuevo.</Text>
          : <Fragment />}

        <Button
          variant="primary"
          style={ctaStyle}
          onClick={() => {
            const inStock = products.filter((p) => p.inStock !== false && !added.has(p.id));
            if (!inStock.length) return;
            hasError = false;
            for (const p of inStock) {
              const vid = resolveVariantId(p);
              if (!vid) continue;
              nube.send("cart:add", () => ({
                cart: { items: [{ variant_id: vid, quantity: 1 }] },
              }));
            }
          }}
        >
          {cfg.ctaText ?? "Agregar seleccionados"}
        </Button>
      </Box>
    );
  };

  function rerender() {
    nube.render(slot, view(nube.getState()));
  }

  rerender();

  nube.on("cart:add:success", () => { hasError = false; rerender(); });
  nube.on("cart:add:fail",    () => { hasError = true;  rerender(); });
  nube.on("cart:update", (state) => {
    const cartProductIds = new Set(state.cart.items.map((i) => String(i.product_id)));
    products.forEach((p) => { if (cartProductIds.has(p.id)) added.add(p.id); });
    rerender();
  });
  nube.on("customer:update", () => rerender());
}
