"use client";

/**
 * HERO
 *
 * Objetivo del bloque: mensaje principal + CTA. El "aha moment" es que el
 * widget adopta SOLO la identidad visual de la tienda.
 *
 * Elección de componentes:
 * - Entrada del texto → Magic UI "Blur Fade" (stagger, una sola vez). Elegido
 *   porque es la animación de entrada más discreta de la librería: no roba
 *   protagonismo al demo, sólo aporta el pulido de "producto premium".
 * - CTA → shadcn "Button" (nuestro design system, accesible y consistente).
 * - Demo del aha → CUSTOM sobre primitivas. Ninguna librería (Magic UI /
 *   Aceternity / nxui) tiene un componente que "re-skinee" un widget con la
 *   identidad de una marca: ese demo ES el mensaje del hero, así que se
 *   construye a medida. Una única animación viva: el morfeo de identidad
 *   (color + tipografía + radio + peso) al cambiar de tienda, con transición
 *   CSS suave y autoplay pausable. Respeta prefers-reduced-motion.
 */

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowRight, ShoppingBag, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BlurFade } from "./magic/blur-fade";

/**
 * Tres tiendas Tiendanube ficticias con identidades bien distintas.
 * El widget adopta cada `identity` en vivo.
 */
type StoreIdentity = {
  id: string;
  name: string;
  tag: string;
  brand: string; // color de marca / acento del widget
  surface: string; // fondo de la vidriera
  card: string; // fondo de la card del widget
  ink: string; // texto principal
  inkSoft: string; // texto secundario
  line: string; // bordes
  radius: string; // radio de la marca
  weightFamily: string; // familia tipográfica que "hereda"
  onBrand: string; // texto sobre el color de marca
};

const STORES: StoreIdentity[] = [
  {
    id: "kombu",
    name: "Kombu",
    tag: "Skincare natural",
    brand: "#1F7A5A",
    surface: "#F1F6F1",
    card: "#FFFFFF",
    ink: "#182420",
    inkSoft: "#5B6B63",
    line: "#E1E9E2",
    radius: "1rem",
    weightFamily: "var(--font-display)",
    onBrand: "#FFFFFF",
  },
  {
    id: "moravibe",
    name: "Moravibe",
    tag: "Indumentaria",
    brand: "#E11D74",
    surface: "#FFF4F8",
    card: "#FFFFFF",
    ink: "#2A0C1C",
    inkSoft: "#8A5A70",
    line: "#F7DCE7",
    radius: "0.4rem",
    weightFamily: "var(--font-display)",
    onBrand: "#FFFFFF",
  },
  {
    id: "fierro",
    name: "Fierro",
    tag: "Fitness & gym",
    brand: "#F97316",
    surface: "#151515",
    card: "#1E1E1E",
    ink: "#F5F5F5",
    inkSoft: "#A3A3A3",
    line: "#2E2E2E",
    radius: "0.25rem",
    weightFamily: "var(--font-sans)",
    onBrand: "#151515",
  },
];

const ROTATE_MS = 3200;

export function Hero({
  ctaHref,
  ctaLabel,
}: {
  ctaHref: string;
  ctaLabel: string;
}) {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const store = STORES[active] ?? STORES[0]!;

  // Autoplay del re-skin. Se apaga con prefers-reduced-motion o al hacer hover.
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    if (reduceMotion) return;
    const t = setInterval(() => {
      if (!pausedRef.current) setActive((i) => (i + 1) % STORES.length);
    }, ROTATE_MS);
    return () => clearInterval(t);
  }, [reduceMotion]);

  // Duración de la transición del morfeo (0 si reduced motion).
  const morph = reduceMotion ? "0ms" : "600ms";

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-6 py-20 md:py-28 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* ---------- Columna copy ---------- */}
        <div className="min-w-0">
          <BlurFade delay={0}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--brand)] opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-[var(--brand)]" />
              </span>
              App para Tiendanube
            </span>
          </BlurFade>

          <BlurFade delay={0.08}>
            <h1 className="mt-6 font-[family-name:var(--font-display)] text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.02em] text-[var(--ink)] sm:text-5xl lg:text-[3.4rem]">
              Tus widgets, con la identidad de tu tienda.{" "}
              <span className="text-[var(--brand)]">Automático.</span>
            </h1>
          </BlurFade>

          <BlurFade delay={0.16}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--ink-muted)]">
              Cross-sell, prueba social y captura de leads que se adaptan solos a
              tus colores y tipografía, miden cada interacción y disparan
              automatizaciones.
            </p>
          </BlurFade>

          <BlurFade delay={0.24}>
            <p className="mt-5 max-w-xl border-l-2 border-[var(--brand)] pl-4 text-[15px] leading-relaxed text-[var(--ink)]">
              Nubea reacciona a lo que ya pasó.{" "}
              <span className="font-semibold">Nube mide por qué no pasó.</span>
            </p>
          </BlurFade>

          <BlurFade delay={0.32}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-12 bg-[var(--brand)] px-6 text-base text-white shadow-sm transition-all hover:bg-[var(--brand-hover)] motion-safe:hover:-translate-y-0.5"
              >
                <a href={ctaHref}>
                  {ctaLabel}
                  <ArrowRight className="size-5" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-[var(--line)] bg-[var(--bg)] px-6 text-base text-[var(--ink)] hover:bg-[var(--bg-soft)]"
              >
                <a href="#como-funciona">Ver cómo funciona</a>
              </Button>
            </div>
          </BlurFade>

          <BlurFade delay={0.4}>
            <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--ink-muted)]">
              {["Instalación gratuita", "Sin tocar el tema", "Listo en minutos"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="size-4 text-[var(--brand)]" />
                    {t}
                  </li>
                ),
              )}
            </ul>
          </BlurFade>
        </div>

        {/* ---------- Columna demo (el aha) ---------- */}
        <BlurFade delay={0.2} direction="up" offset={12} className="min-w-0">
          <div
            className="relative"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {/* Selector de tiendas (tabs) */}
            <div
              role="tablist"
              aria-label="Elegí una tienda"
              className="mb-4 flex flex-wrap gap-2"
            >
              {STORES.map((s, i) => (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={i === active}
                  onClick={() => setActive(i)}
                  className={cn(
                    "group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-all",
                    i === active
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                      : "border-[var(--line)] bg-[var(--bg)] text-[var(--ink-muted)] hover:border-[var(--ink)]/30",
                  )}
                >
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: s.brand }}
                  />
                  {s.name}
                </button>
              ))}
            </div>

            {/* Vidriera + widget que hereda la identidad */}
            <div
              className="relative overflow-hidden rounded-2xl border p-4 shadow-[0_1px_0_rgba(0,0,0,0.02),0_24px_48px_-24px_rgba(0,0,0,0.25)] ring-1 ring-black/[0.03]"
              style={{
                backgroundColor: store.surface,
                borderColor: store.line,
                transition: `background-color ${morph} ease, border-color ${morph} ease`,
              }}
            >
              {/* Header de la vidriera */}
              <div className="mb-4 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="flex size-7 items-center justify-center rounded-lg text-[13px] font-bold"
                    style={{
                      backgroundColor: store.brand,
                      color: store.onBrand,
                      borderRadius: store.radius,
                      fontFamily: store.weightFamily,
                      transition: `background-color ${morph} ease, border-radius ${morph} ease`,
                    }}
                  >
                    {store.name.charAt(0)}
                  </span>
                  <div className="leading-tight">
                    <p
                      className="text-[13px] font-semibold"
                      style={{
                        color: store.ink,
                        fontFamily: store.weightFamily,
                        transition: `color ${morph} ease`,
                      }}
                    >
                      {store.name}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: store.inkSoft, transition: `color ${morph} ease` }}
                    >
                      {store.tag}
                    </p>
                  </div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                  style={{
                    backgroundColor: `${store.brand}1A`,
                    color: store.brand,
                    transition: `background-color ${morph} ease, color ${morph} ease`,
                  }}
                >
                  Widget Nube
                </span>
              </div>

              {/* La card del widget (cross-sell) */}
              <div
                className="p-4"
                style={{
                  backgroundColor: store.card,
                  borderRadius: store.radius,
                  border: `1px solid ${store.line}`,
                  transition: `background-color ${morph} ease, border-radius ${morph} ease, border-color ${morph} ease`,
                }}
              >
                <p
                  className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold"
                  style={{
                    color: store.ink,
                    fontFamily: store.weightFamily,
                    transition: `color ${morph} ease`,
                  }}
                >
                  <ShoppingBag className="size-4" style={{ color: store.brand }} />
                  Completá tu compra
                </p>

                <div className="flex items-center gap-3">
                  <span
                    className="size-14 shrink-0"
                    style={{
                      borderRadius: store.radius,
                      background: `linear-gradient(135deg, ${store.brand}, ${store.brand}66)`,
                      transition: `background ${morph} ease, border-radius ${morph} ease`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium"
                      style={{
                        color: store.ink,
                        transition: `color ${morph} ease`,
                      }}
                    >
                      Kit complementario
                    </p>
                    <p
                      className="text-[13px]"
                      style={{ color: store.inkSoft, transition: `color ${morph} ease` }}
                    >
                      $12.900{" "}
                      <span
                        className="font-semibold"
                        style={{ color: store.brand, transition: `color ${morph} ease` }}
                      >
                        · 20% OFF
                      </span>
                    </p>
                  </div>
                  <button
                    className="flex items-center gap-1 px-3 py-2 text-[13px] font-semibold"
                    style={{
                      backgroundColor: store.brand,
                      color: store.onBrand,
                      borderRadius: store.radius,
                      fontFamily: store.weightFamily,
                      transition: `background-color ${morph} ease, border-radius ${morph} ease`,
                    }}
                  >
                    <Plus className="size-3.5" />
                    Agregar
                  </button>
                </div>
              </div>
            </div>

            {/* Caption */}
            <p className="mt-4 text-center text-sm text-[var(--ink-muted)]">
              El mismo widget. La identidad de cada tienda.{" "}
              <span className="text-[var(--ink)]">Sin diseñar nada.</span>
            </p>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
