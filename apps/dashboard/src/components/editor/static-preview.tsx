"use client";

import type { CSSProperties } from "react";
import type { ThemeTokens } from "@nube/contracts";

/**
 * Static, dependency-free preview for F2. It approximates the rendered block by mapping
 * theme tokens to inline CSS. The REAL preview (mounting the runtime Web Component) is
 * wired in F3 once @nube/runtime exists.
 */

const RADIUS: Record<string, string> = { none: "0", sm: "4px", md: "8px", lg: "12px", xl: "16px", full: "9999px" };
const SPACE: Record<string, string> = { xs: "8px", sm: "12px", md: "16px", lg: "24px", xl: "32px" };
const SHADOW: Record<string, string> = {
  none: "none",
  sm: "0 1px 2px rgba(0,0,0,.08)",
  md: "0 4px 12px rgba(0,0,0,.12)",
  lg: "0 10px 30px rgba(0,0,0,.18)",
};

type Config = Record<string, unknown>;

export function StaticPreview({
  definitionKey,
  variant,
  theme,
  config,
}: {
  definitionKey: string;
  variant: string;
  theme: ThemeTokens;
  config: Config;
}) {
  const c = theme.colors;
  const surface: CSSProperties = {
    background: c.bg,
    color: c.text,
    borderRadius: RADIUS[theme.radius],
    padding: SPACE[theme.spacing],
    boxShadow: SHADOW[theme.shadow],
    border: `1px solid ${c.border ?? "transparent"}`,
    fontFamily:
      theme.typography.fontFamily === "serif" ? "Georgia, serif" : theme.typography.fontFamily === "mono" ? "ui-monospace, monospace" : "inherit",
  };
  const cta: CSSProperties = {
    background: c.accent,
    color: c.accentText ?? "#fff",
    borderRadius: RADIUS[theme.radius],
    padding: "8px 14px",
    fontWeight: 600,
    display: "inline-block",
  };

  return (
    <div style={surface} className="w-full max-w-md text-sm">
      {definitionKey === "bundle-cross-sell" && (() => {
        type BProduct = { id?: string; title?: string; image?: string; price?: string; oldPrice?: string; variants?: { id: string; label: string }[]; inStock?: boolean };
        const products = (config.products as BProduct[]) ?? [];
        const compact = variant === "compact";
        const sq = compact ? 48 : 60;
        const btn = compact ? 40 : 44;
        return (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              {Boolean(config.eyebrow) && (
                <p style={{ color: c.accent, fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", margin: "0 0 6px" }}>
                  {config.eyebrow as string}
                </p>
              )}
              <strong style={{ fontSize: 18, letterSpacing: "-.02em" }}>{(config.title as string) || "Sumá estos complementos"}</strong>
            </div>
            {Boolean(config.discountLabel) && (
              <span style={{ ...cta, padding: "3px 9px", fontSize: 12, flex: "none" }}>{config.discountLabel as string}</span>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: compact ? 0 : 10 }}>
            {products.length === 0 && (
              <div style={{ color: c.muted ?? c.text, fontSize: 13 }}>(agregá productos complementarios)</div>
            )}
            {products.map((p, i) => {
              const sold = p.inStock === false;
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: compact ? 12 : 14,
                    padding: compact ? "12px 0" : 12,
                    border: compact ? undefined : `1px solid ${c.border ?? "#e5e5ea"}`,
                    borderTop: compact && i > 0 ? `1px solid ${c.border ?? "#e5e5ea"}` : undefined,
                    borderRadius: compact ? 0 : 12,
                    background: compact ? undefined : c.bg,
                    opacity: sold ? 0.6 : 1,
                  }}
                >
                  <div style={{ flex: "none", width: sq, height: sq, borderRadius: 10, overflow: "hidden", background: c.surface ?? "#eee", boxShadow: `inset 0 0 0 1px ${c.border ?? "rgba(0,0,0,.06)"}` }}>
                    {p.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    )}
                  </div>
                  <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: compact ? 14 : 15 }}>{p.title || p.id || "Producto"}</div>
                    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 3 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                        {p.price && <span style={{ fontWeight: 700, fontSize: compact ? 14 : 16 }}>{p.price}</span>}
                        {p.oldPrice && <span style={{ fontSize: 12, color: c.muted ?? c.text, textDecoration: "line-through" }}>{p.oldPrice}</span>}
                        {sold && <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: c.muted ?? c.text }}>Sin stock</span>}
                      </div>
                      {!sold && p.variants && p.variants.length > 0 && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: c.text, background: c.bg, border: `1px solid ${c.border ?? "#ddd"}`, borderRadius: 8, padding: "5px 9px" }}>
                          {p.variants[0]?.label}
                          <span style={{ color: c.muted ?? c.text }}>▾</span>
                        </span>
                      )}
                    </div>
                  </div>
                  {sold ? (
                    <span style={{ flex: "none", border: `1px dashed ${c.accent}`, color: c.accent, borderRadius: 11, height: btn, padding: "0 14px", fontSize: 12.5, fontWeight: 700, display: "inline-flex", alignItems: "center" }}>
                      Avísame
                    </span>
                  ) : (
                    <span style={{ flex: "none", width: btn, height: btn, borderRadius: 11, background: c.accent, color: c.accentText ?? "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>
                      +
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 12, borderTop: `1px solid ${c.border ?? "#e5e5ea"}` }}>
            <span style={cta}>{(config.ctaText as string) || "Agregar seleccionados"}</span>
          </div>
        </div>
        );
      })()}

      {definitionKey === "trust-benefits" && (
        <div className="space-y-3">
          {Boolean(config.title) && <strong>{config.title as string}</strong>}
          <div className="grid grid-cols-2 gap-2">
            {((config.benefits as { title: string; text?: string }[]) ?? []).map((b, i) => (
              <div key={i} className="rounded p-2" style={{ background: c.surface ?? "transparent" }}>
                <div className="font-medium">{b.title || "Beneficio"}</div>
                {b.text && <div style={{ color: c.muted ?? c.text, fontSize: 12 }}>{b.text}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {definitionKey === "lead-capture" && (() => {
        const wantEmail = config.collectEmail !== false;
        const wantWhatsapp = config.collectWhatsapp === true;
        const both = wantEmail && wantWhatsapp;
        // Active channel drives the single input placeholder; email leads when present.
        const activeIsEmail = wantEmail;
        return (
        <div className="space-y-3">
          <strong>{(config.headline as string) || "Desbloqueá tu cupón"}</strong>
          {Boolean(config.description) && (
            <p style={{ color: c.muted ?? c.text }}>{config.description as string}</p>
          )}
          {both && (
            <div
              className="flex gap-1 rounded p-[3px]"
              style={{ background: c.surface ?? "#fff", border: `1px solid ${c.border ?? "#ddd"}` }}
            >
              {[
                { label: "Email", on: activeIsEmail },
                { label: "Teléfono", on: !activeIsEmail },
              ].map((t) => (
                <span
                  key={t.label}
                  className="flex-1 rounded px-2 py-1.5 text-center text-xs font-semibold"
                  style={
                    t.on
                      ? { background: c.bg, color: c.text, boxShadow: "0 1px 2px rgba(0,0,0,.08)" }
                      : { color: c.muted ?? c.text }
                  }
                >
                  {t.label}
                </span>
              ))}
            </div>
          )}
          <div
            className="rounded px-3 py-2 text-xs"
            style={{ background: c.surface ?? "#fff", border: `1px solid ${c.border ?? "#ddd"}`, color: c.muted ?? c.text }}
          >
            {activeIsEmail ? "tu@email.com" : "+54 9 11 1234 5678"}
          </div>
          <span style={cta}>{(config.buttonText as string) || "Quiero mi cupón"}</span>
        </div>
        );
      })()}

      {definitionKey === "smart-nudge" && (
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <strong>{(config.headline as string) || "¿Te vas? Llevate 10% OFF"}</strong>
            <span style={{ color: c.muted ?? c.text, cursor: "pointer" }}>×</span>
          </div>
          {Boolean(config.message) && <p style={{ color: c.muted ?? c.text }}>{config.message as string}</p>}
          <span style={cta}>{(config.ctaText as string) || "Mostrar mi cupón"}</span>
          <p style={{ color: c.muted ?? c.text, fontSize: 11 }}>
            Aparece como toast según intención ({(config.trigger as string) || "exit_intent"}).
          </p>
        </div>
      )}

      {definitionKey === "content-modal" && (() => {
        const overlayOpacity = typeof config.overlayOpacity === "number" ? config.overlayOpacity : 50;
        return (
        <div className="space-y-3">
          <span style={cta}>{(config.triggerText as string) || "Ver más"}</span>
          <div
            className="relative overflow-hidden rounded"
            style={{ background: `rgba(0,0,0,${overlayOpacity / 100})`, padding: 16 }}
          >
          <div
            className="space-y-2 rounded p-3"
            style={{ background: c.bg, color: c.text, border: `1px solid ${c.border ?? "#ddd"}` }}
          >
            <div className="flex items-center justify-between">
              <strong>{(config.modalTitle as string) || (config.triggerText as string) || "Modal"}</strong>
              <span style={{ color: c.muted ?? c.text }}>×</span>
            </div>
            {Boolean(config.intro) && (
              <p style={{ color: c.muted ?? c.text, fontSize: 12 }}>{config.intro as string}</p>
            )}
            {variant === "table" ? (
              <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 12 }}>
                <thead>
                  <tr>
                    {((config.columns as { label?: string }[]) ?? [{ label: "Col" }]).map((col, i) => (
                      <th
                        key={i}
                        style={{ border: `1px solid ${c.border ?? "#ddd"}`, padding: "4px 8px", textAlign: "left", background: c.bg }}
                      >
                        {col.label || "—"}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {((config.rows as Record<string, string>[]) ?? []).slice(0, 3).map((row, ri) => (
                    <tr key={ri}>
                      {((config.columns as unknown[]) ?? [0]).map((_, ci) => (
                        <td key={ci} style={{ border: `1px solid ${c.border ?? "#ddd"}`, padding: "4px 8px" }}>
                          {row[`c${ci + 1}`] || ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="space-y-1.5">
                {((config.sections as { heading?: string; body?: string }[]) ?? []).map((s, i) => (
                  <div key={i}>
                    {s.heading && <div className="font-medium">{s.heading}</div>}
                    {s.body && <div style={{ color: c.muted ?? c.text, fontSize: 12 }}>{s.body}</div>}
                  </div>
                ))}
                {!(config.sections as unknown[])?.length && (
                  <div style={{ color: c.muted ?? c.text, fontSize: 12 }}>(agregá secciones de contenido)</div>
                )}
              </div>
            )}
          </div>
          </div>
        </div>
        );
      })()}

      {definitionKey === "style-reel" && (
        <div className="w-full max-w-lg space-y-3">
          {Boolean(config.title) && <strong className="text-base">{config.title as string}</strong>}
          {Boolean(config.hint) && (
            <p style={{ color: c.muted ?? c.text, fontSize: 12 }}>{config.hint as string}</p>
          )}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {((config.slides as { title?: string; text?: string; imageUrl?: string }[]) ?? []).map((s, i) => (
              <div
                key={i}
                className="min-w-[160px] shrink-0 rounded p-3"
                style={{
                  background: c.surface ?? c.bg,
                  border: `1px solid ${c.border ?? "#ddd"}`,
                  borderRadius: RADIUS[theme.radius],
                }}
              >
                {s.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.imageUrl} alt="" className="mb-2 aspect-[3/4] w-full rounded object-cover" />
                )}
                {s.title && <div className="text-sm font-semibold">{s.title}</div>}
                {s.text && (
                  <div style={{ color: c.muted ?? c.text, fontSize: 11, marginTop: 4 }}>{s.text}</div>
                )}
              </div>
            ))}
          </div>
          {Boolean(config.reelsOnTap) && (
            <p style={{ color: c.muted ?? c.text, fontSize: 11 }}>
              En mobile: tap abre visor Reels con swipe vertical.
            </p>
          )}
        </div>
      )}

      {definitionKey === "product-faq" && (() => {
        const items = (config.items as { question: string; answer: string }[]) ?? [];
        const bordered = variant === "bordered";
        return (
          <div className="w-full space-y-3">
            {Boolean(config.title) && <strong className="text-base">{config.title as string}</strong>}
            <div style={{ display: "flex", flexDirection: "column", gap: bordered ? 8 : 0 }}>
              {items.map((it, i) => (
                <div
                  key={i}
                  style={
                    bordered
                      ? { border: `1px solid ${c.border ?? "#e5e5ea"}`, borderRadius: RADIUS[theme.radius], padding: "10px 12px" }
                      : { borderBottom: `1px solid ${c.border ?? "#e5e5ea"}`, padding: "10px 0" }
                  }
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontWeight: 600 }}>
                    <span>{it.question}</span>
                    <span style={{ color: c.muted ?? c.text, transform: i === 0 ? "rotate(180deg)" : undefined, transition: "transform .2s" }}>⌄</span>
                  </div>
                  {i === 0 && it.answer && (
                    <p style={{ color: c.muted ?? c.text, fontSize: 13, marginTop: 6 }}>{it.answer}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {definitionKey === "product-wishlist" && (() => {
        const active = (config.activeColor as string) || "#e11d48";
        return (
          <div className="flex flex-col items-center gap-2">
            <div
              style={{
                position: "relative",
                width: 150,
                height: 150,
                borderRadius: RADIUS[theme.radius],
                overflow: "hidden",
                background: c.surface ?? "#f1f1f4",
                border: `1px solid ${c.border ?? "#e5e5ea"}`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 10,
                  right: 10,
                  width: 38,
                  height: 38,
                  borderRadius: 9999,
                  background: c.bg,
                  boxShadow: "0 2px 8px rgba(0,0,0,.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 19,
                  color: active,
                }}
              >
                ♥
              </div>
            </div>
            {Boolean(config.label) && (
              <p style={{ color: c.muted ?? c.text, fontSize: 12 }}>{config.label as string}</p>
            )}
          </div>
        );
      })()}

      {definitionKey === "image-text" && (() => {
        const layout = (config.layout as string) || "image_left";
        const wide = variant === "wide-image";
        const img = (
          <div
            style={{
              flex: wide ? "0 0 55%" : "1 1 50%",
              aspectRatio: "4/3",
              borderRadius: RADIUS[theme.radius],
              overflow: "hidden",
              background: c.surface ?? "#eee",
              border: `1px solid ${c.border ?? "#e5e5ea"}`,
            }}
          >
            {Boolean(config.image) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={config.image as string} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            )}
          </div>
        );
        const txt = (
          <div style={{ flex: "1 1 45%", display: "flex", flexDirection: "column", gap: 6, justifyContent: "center" }}>
            {Boolean(config.heading) && <strong style={{ fontSize: 16, letterSpacing: "-.01em" }}>{config.heading as string}</strong>}
            {Boolean(config.body) && (
              <p style={{ color: c.muted ?? c.text, fontSize: 12, lineHeight: 1.5 }}>{(config.body as string).slice(0, 110)}</p>
            )}
            {Boolean(config.ctaLabel) && (
              <span style={{ ...cta, alignSelf: "flex-start", fontSize: 12, padding: "6px 12px", marginTop: 2 }}>{config.ctaLabel as string}</span>
            )}
          </div>
        );
        return (
          <div style={{ display: "flex", gap: 14, alignItems: "stretch", width: "100%" }}>
            {layout === "image_right" ? (
              <>
                {txt}
                {img}
              </>
            ) : (
              <>
                {img}
                {txt}
              </>
            )}
          </div>
        );
      })()}

      {definitionKey === "content-tabs" && (() => {
        const tabs = (config.tabs as { label: string; content: string }[]) ?? [];
        const pills = variant === "pills";
        return (
          <div className="w-full space-y-3">
            <div style={{ display: "flex", gap: pills ? 8 : 0, borderBottom: pills ? undefined : `1px solid ${c.border ?? "#e5e5ea"}` }}>
              {tabs.map((t, i) => (
                <span
                  key={i}
                  style={
                    pills
                      ? {
                          padding: "6px 14px",
                          borderRadius: 9999,
                          fontSize: 13,
                          fontWeight: 600,
                          background: i === 0 ? c.accent : c.surface ?? "#f1f1f4",
                          color: i === 0 ? c.accentText ?? "#fff" : c.text,
                        }
                      : {
                          padding: "8px 14px",
                          fontSize: 13,
                          fontWeight: 600,
                          color: i === 0 ? c.accent : c.muted ?? c.text,
                          borderBottom: i === 0 ? `2px solid ${c.accent}` : "2px solid transparent",
                          marginBottom: -1,
                        }
                  }
                >
                  {t.label}
                </span>
              ))}
            </div>
            {tabs[0]?.content && (
              <p style={{ color: c.muted ?? c.text, fontSize: 13, lineHeight: 1.5 }}>{tabs[0].content}</p>
            )}
          </div>
        );
      })()}
    </div>
  );
}
