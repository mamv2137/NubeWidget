import { Box, Button, Fragment, Image, Select, Text } from "@tiendanube/nube-sdk-jsx";
import type { NubeSDK, NubeSDKState, UISlot } from "@tiendanube/nube-sdk-types";
import { BUNDLE_CROSS_SELL_ELEMENTS as EL } from "@nube/blocks/elements";
import {
  resolveTheme,
  resolveElementStyle,
  resolveElementHoverStyle,
  sdkStyleWithHover,
  sdkEntranceStyle,
  px,
  type SdkBlock,
  type SdkProduct,
  type CrossSellConfig,
  type ResolvedTheme,
  type SdkElementStyles,
} from "../types";

const DEFAULT_SLOT = "before_main_content";
const SUCCESS = "#1f9d55";

function fmtPrice(raw: string | undefined): string {
  if (!raw) return "";
  const n = parseFloat(raw);
  if (isNaN(n)) return raw;
  return "$ " + Math.round(n).toLocaleString("es-AR");
}

export function mountBundleCrossSell(nube: NubeSDK, block: SdkBlock) {
  const cfg = block.config as CrossSellConfig;
  const products = cfg.products ?? [];
  const slot = (block.anchor ?? DEFAULT_SLOT) as UISlot;
  const th = resolveTheme(block.theme);
  const el = block.element_styles as SdkElementStyles | undefined;
  const compact = block.structural_variant === "compact";

  const addedVariants = new Set<number>();
  const selectedVariants = new Map<string, string>(
    products.map((p) => [p.id, p.variants?.[0]?.id ?? ""])
  );
  let hasError = false;

  function syncAddedFromCart(state: NubeSDKState) {
    addedVariants.clear();
    for (const item of state.cart.items) {
      addedVariants.add(item.variant_id);
    }
  }

  function resolveVariantId(p: SdkProduct): number | null {
    const vid = selectedVariants.get(p.id) || p.variants?.[0]?.id;
    if (!vid) return null;
    const n = parseInt(vid, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function productRow(p: SdkProduct, t: ResolvedTheme, index: number) {
    const vid = resolveVariantId(p);
    const isAdded = vid !== null && addedVariants.has(vid);
    const soldOut = p.inStock === false;
    const hasVariants = p.variants && p.variants.length > 1;
    const currentVariantId = selectedVariants.get(p.id) ?? p.variants?.[0]?.id ?? "";
    const addSize = compact ? 40 : 44;
    const thumbSize = compact ? 52 : 66;

    const cardStyle = resolveElementStyle(EL.card, el, {
      backgroundColor: t.bg,
      ...(compact
        ? { padding: "13px 4px" }
        : {
            border: `1px solid ${t.border}`,
            borderRadius: px(Math.round(t.radius * 0.8)),
            padding: "14px",
          }),
    }, t);

    const cardHover = resolveElementHoverStyle(EL.card, el, t);

    const addBtnStyle = resolveElementStyle(EL.addBtn, el, {
      backgroundColor: isAdded ? SUCCESS : t.accent,
      color: t.accentText,
      border: `1px solid ${isAdded ? SUCCESS : t.border}`,
      borderRadius: px(Math.round(t.radius * 0.55)),
      width: px(addSize),
      height: px(addSize),
      minWidth: px(addSize),
      padding: "0",
      fontWeight: "700",
      fontSize: "18px",
      transition: "background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, transform 0.18s ease",
    }, t);
    const addBtnHover = resolveElementHoverStyle(EL.addBtn, el, t);

    const variantSelectStyle = {
      fontSize: "12px",
      fontWeight: "600",
      color: t.text,
      backgroundColor: t.bg,
      border: `1px solid ${t.border}`,
      borderRadius: px(Math.round(t.radius * 0.45)),
      padding: "6px 28px 6px 11px",
    };

    return (
      <Box
        key={p.id}
        direction="row"
        alignItems="center"
        gap={compact ? "13px" : "15px"}
        style={{
          ...sdkStyleWithHover(cardStyle, cardHover),
          ...(compact && index > 0
            ? { borderTop: `1px solid ${t.border}` }
            : {}),
          ...(soldOut ? { opacity: "0.55" } : {}),
          ...(!compact ? { transition: "background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.25s ease, transform 0.25s ease" } : {}),
        }}
      >
        {p.image
          ? <Box
              width={px(thumbSize)}
              height={px(thumbSize)}
              style={{ flex: "none", borderRadius: px(Math.round(t.radius * 0.55)), overflow: "hidden" }}
            >
              <Image src={p.image} alt={p.title ?? ""} width={px(thumbSize)} height={px(thumbSize)} />
            </Box>
          : <Box
              width={px(thumbSize)}
              height={px(thumbSize)}
              background={t.surface}
              borderRadius={px(Math.round(t.radius * 0.55))}
              style={{ flex: "none" }}
            >
              <Text color="transparent"> </Text>
            </Box>}

        <Box direction="col" gap="5px" style={{ flex: "1", minWidth: "0" }}>
          <Text
            modifiers={["bold"]}
            style={{ color: t.text, fontSize: compact ? "14px" : "15px", fontWeight: "600", lineHeight: "1.25" }}
          >{p.title ?? p.id}</Text>

          <Box direction="row" gap="10px" alignItems="center" style={{ flexWrap: "wrap" }}>
            {(p.price || p.oldPrice)
              ? <Box direction="row" gap="8px" alignItems="center">
                  {p.price
                    ? <Text style={{ color: t.text, fontWeight: "700", fontSize: compact ? "14px" : "16px" }}>
                        {fmtPrice(p.price)}
                      </Text>
                    : <Fragment />}
                  {p.oldPrice
                    ? <Text style={{ color: t.muted, fontSize: "12px", textDecoration: "line-through" }}>
                        {fmtPrice(p.oldPrice)}
                      </Text>
                    : <Fragment />}
                </Box>
              : <Fragment />}
            {soldOut
              ? <Text style={{ color: t.muted, fontSize: "11px", fontWeight: "700", textTransform: "uppercase" }}>
                  Sin stock
                </Text>
              : hasVariants
                ? <Select
                    name={`variant-${p.id}`}
                    label=""
                    value={currentVariantId}
                    options={(p.variants ?? []).map((v) => ({ label: v.label, value: v.id }))}
                    style={{ select: variantSelectStyle }}
                    onChange={({ value }) => {
                      if (value) selectedVariants.set(p.id, value);
                      rerender();
                    }}
                  />
                : <Fragment />}
          </Box>
        </Box>

        {soldOut
          ? <Button
              variant="transparent"
              style={{
                border: `1px dashed ${t.border}`,
                backgroundColor: t.surface,
                color: t.accent,
                borderRadius: px(Math.round(t.radius * 0.55)),
                height: px(addSize),
                padding: "0 14px",
                fontSize: "12.5px",
                fontWeight: "700",
                whiteSpace: "nowrap",
              }}
              onClick={() => {}}
            >Avísame</Button>
          : <Button
              variant="transparent"
              disabled={vid === null || isAdded}
              ariaLabel={`Agregar ${p.title ?? p.id}`}
              style={sdkStyleWithHover(addBtnStyle, addBtnHover) as Record<string, string>}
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
    const containerStyle = {
      ...resolveElementStyle(EL.container, el, {
      backgroundColor: th.bg,
      color: th.text,
      border: `1px solid ${th.border}`,
      borderRadius: px(th.radius),
      boxShadow: th.shadow,
      padding: px(th.space),
      fontFamily: th.fontFamily,
      fontSize: "14px",
      lineHeight: "1.5",
    }, th),
      ...sdkEntranceStyle(th.animation),
    };

    const eyebrowStyle = resolveElementStyle(EL.eyebrow, el, {
      color: th.accent,
      fontSize: "11px",
      fontWeight: "700",
      letterSpacing: "0.12em",
      textTransform: "uppercase",
    }, th);

    const titleStyle = resolveElementStyle(EL.title, el, {
      color: th.text,
      fontSize: "20px",
      fontWeight: th.headingWeight,
      lineHeight: "1.15",
      letterSpacing: "-0.02em",
    }, th);

    const discountStyle = resolveElementStyle(EL.discount, el, {
      backgroundColor: th.accent,
      color: th.accentText,
      borderRadius: px(th.radiusSm),
      padding: "2px 8px",
      fontSize: "12px",
      fontWeight: "600",
    }, th);

    const ctaStyle = resolveElementStyle(EL.cta, el, {
      backgroundColor: th.accent,
      color: th.accentText,
      border: `1px solid ${th.accent}`,
      borderRadius: px(th.radius),
      fontWeight: "700",
      padding: "10px 14px",
      fontSize: "14px",
      transition: "background-color 0.2s ease, color 0.2s ease, filter 0.2s ease",
    }, th);
    const ctaHover = resolveElementHoverStyle(EL.cta, el, th);

    return (
      <Box direction="col" gap="10px" style={containerStyle}>
        <Box direction="row" justifyContent="space-between" alignItems="start" gap="14px">
          <Box direction="col" gap="6px" style={{ minWidth: "0" }}>
            {cfg.eyebrow
              ? <Text modifiers={["uppercase", "bold"]} style={eyebrowStyle}>{cfg.eyebrow}</Text>
              : <Fragment />}
            <Text style={titleStyle}>{cfg.title ?? "Sumá a tu compra"}</Text>
          </Box>
          {cfg.discountLabel
            ? <Text modifiers={["bold"]} style={{ ...discountStyle, alignSelf: "flex-start" }}>
                {cfg.discountLabel}
              </Text>
            : <Fragment />}
        </Box>

        <Box direction="col" gap={compact ? "0px" : "11px"}>
          <Fragment>{products.map((p, i) => productRow(p, th, i))}</Fragment>
        </Box>

        {hasError
          ? <Text style={{ color: "#c0392b" }}>No se pudo agregar. Intentá de nuevo.</Text>
          : <Fragment />}

        <Box
          direction="row"
          style={{ paddingTop: "14px", borderTop: `1px solid ${th.border}`, justifyContent: "flex-end" }}
        >
          <Button
            variant="transparent"
            style={sdkStyleWithHover(ctaStyle, ctaHover) as Record<string, string>}
            onClick={() => {
              const inStock = products.filter((p) => {
                if (p.inStock === false) return false;
                const vid = resolveVariantId(p);
                return vid !== null && !addedVariants.has(vid);
              });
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
      </Box>
    );
  };

  function rerender() {
    nube.render(slot, view(nube.getState()));
  }

  syncAddedFromCart(nube.getState());
  rerender();

  nube.on("cart:add:success", () => {
    hasError = false;
    syncAddedFromCart(nube.getState());
    rerender();
  });
  nube.on("cart:add:fail",    () => { hasError = true;  rerender(); });
  nube.on("cart:update", (state) => {
    syncAddedFromCart(state);
    rerender();
  });
  nube.on("customer:update", () => rerender());
}
