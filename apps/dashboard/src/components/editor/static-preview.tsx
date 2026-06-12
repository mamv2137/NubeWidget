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
      {definitionKey === "bundle-cross-sell" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <strong>{(config.title as string) || "Título del combo"}</strong>
            {Boolean(config.discountLabel) && (
              <span style={{ ...cta, padding: "2px 8px", fontSize: 12 }}>{config.discountLabel as string}</span>
            )}
          </div>
          <div className="space-y-1" style={{ color: c.muted ?? c.text }}>
            {((config.products as { id: string; title?: string }[]) ?? []).map((p, i) => (
              <div key={i}>• {p.title || p.id || "Producto"}</div>
            ))}
            {(!(config.products as unknown[])?.length) && <div>• (agregá productos)</div>}
          </div>
          <span style={cta}>{(config.ctaText as string) || "Agregar combo"}</span>
        </div>
      )}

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

      {definitionKey === "lead-capture" && (
        <div className="space-y-3">
          <strong>{(config.headline as string) || "Desbloqueá tu cupón"}</strong>
          {Boolean(config.description) && (
            <p style={{ color: c.muted ?? c.text }}>{config.description as string}</p>
          )}
          <div
            className="rounded px-3 py-2 text-xs"
            style={{ background: c.surface ?? "#fff", border: `1px solid ${c.border ?? "#ddd"}`, color: c.muted ?? c.text }}
          >
            {config.collectWhatsapp ? "+54 9 …" : "tu@email.com"}
          </div>
          <span style={cta}>{(config.buttonText as string) || "Quiero mi cupón"}</span>
        </div>
      )}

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
    </div>
  );
}
