import {
  Blocks,
  BarChart3,
  Zap,
  ArrowRight,
  AlertCircle,
  ShoppingCart,
  Heart,
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  MousePointerClick,
  Store,
  Plug,
  Check,
} from "lucide-react";
import { getStoreSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const STATS = [
  { value: "10+", label: "widgets listos para usar" },
  { value: "0", label: "líneas de código que tocás" },
  { value: "<5 min", label: "para publicar el primero" },
  { value: "100%", label: "compatible con Tiendanube" },
];

const FEATURES = [
  {
    icon: Blocks,
    title: "Widgets de conversión",
    desc: "Cross-sell, FAQs, prueba social y banners que se insertan en tu tienda sin tocar el código del tema.",
  },
  {
    icon: BarChart3,
    title: "Métricas en tiempo real",
    desc: "Vistas, clics, CTR y carritos asistidos por cada widget. Sabé exactamente qué te hace vender más.",
  },
  {
    icon: Zap,
    title: "Automatizaciones",
    desc: "Disparás acciones según el comportamiento de tus visitas: emails, cupones, WhatsApp y más.",
  },
];

const WIDGETS = [
  { icon: ShoppingCart, name: "Bundle / Cross-sell", tag: "Vender más" },
  { icon: Sparkles, name: "Smart Nudge", tag: "Vender más" },
  { icon: MessageSquare, name: "Lead capture", tag: "Capturar" },
  { icon: Heart, name: "Favoritos", tag: "Engagement" },
  { icon: ShieldCheck, name: "Trust & Benefits", tag: "Confianza" },
  { icon: HelpCircle, name: "FAQ Accordion", tag: "Informar" },
];

const STEPS = [
  {
    icon: Plug,
    title: "Conectá tu tienda",
    desc: "Autorizás NubeWidgets en tu panel de Tiendanube en un clic. Sin instalaciones ni cambios de tema.",
  },
  {
    icon: MousePointerClick,
    title: "Elegí y personalizá",
    desc: "Seleccionás un widget del catálogo, lo configurás con preview en vivo y decidís dónde aparece.",
  },
  {
    icon: Store,
    title: "Publicá y medí",
    desc: "Activás el widget en tu tienda y seguís su rendimiento desde el panel de métricas.",
  },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ install?: string }>;
}) {
  const { install } = await searchParams;
  const storeId = await getStoreSession();
  const loggedIn = !!storeId;
  const ctaHref = loggedIn ? "/app" : "/api/auth/install";
  const ctaLabel = loggedIn ? "Ir al panel" : "Conectar con Tiendanube";

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] [--brand:#2563EB] [--brand-hover:#1D4ED8] [--cta:#EA580C] [--cta-hover:#C2410C]">
      {/* ---------------- Nav ---------------- */}
      <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-[#F8FAFC]/80 backdrop-blur supports-[backdrop-filter]:bg-[#F8FAFC]/70">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <a
            href="#top"
            className="flex items-center gap-2 rounded-md text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
              <Blocks className="size-5" />
            </span>
            NubeWidgets
          </a>
          <div className="hidden items-center gap-8 text-sm font-medium text-[#475569] md:flex">
            <a href="#features" className="transition-colors hover:text-[#0F172A]">Funciones</a>
            <a href="#widgets" className="transition-colors hover:text-[#0F172A]">Widgets</a>
            <a href="#como-funciona" className="transition-colors hover:text-[#0F172A]">Cómo funciona</a>
          </div>
          <a
            href={ctaHref}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
          >
            {loggedIn ? "Ir al panel" : "Conectar tienda"}
          </a>
        </nav>
      </header>

      <main id="top">
        {/* ---------------- Hero ---------------- */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(37,99,235,0.10),transparent)]"
          />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:py-24 lg:grid-cols-2">
            <div className="space-y-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#475569]">
                <span className="size-1.5 rounded-full bg-[#22C55E]" />
                App para Tiendanube · Nuvemshop
              </span>
              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
                Convertí visitas en ventas con{" "}
                <span className="text-[var(--brand)]">widgets inteligentes</span>.
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-[#475569]">
                Sumá cross-sell, prueba social, captura de leads y automatizaciones
                a tu tienda Tiendanube. Sin programar, sin tocar el tema, con
                métricas reales de cada bloque.
              </p>
              {install === "error" && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 p-3 text-sm text-[#B91C1C]"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>Hubo un problema durante la instalación. Intentá de nuevo.</span>
                </div>
              )}
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href={ctaHref}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--cta)] px-6 text-base font-semibold text-white shadow-sm transition-all hover:bg-[var(--cta-hover)] motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cta)]"
                >
                  {ctaLabel}
                  <ArrowRight className="size-5" />
                </a>
                <a
                  href="#como-funciona"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-6 text-base font-semibold text-[#0F172A] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
                >
                  Ver cómo funciona
                </a>
              </div>
              <p className="text-sm text-[#64748B]">
                Instalación gratuita · Compatible con todos los temas · Listo en minutos
              </p>
            </div>

            {/* Hero visual: mock de un widget cross-sell */}
            <div className="relative" aria-hidden="true">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[var(--brand)]/10 to-[var(--cta)]/10 blur-2xl" />
              <div className="relative rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
                    Combiná tu look
                  </span>
                  <span className="rounded-md bg-[var(--cta)] px-2 py-0.5 text-xs font-bold text-white">
                    -15%
                  </span>
                </div>
                <h3 className="mb-4 text-lg font-bold">Sumá estos complementos</h3>
                <div className="space-y-3">
                  {[
                    { name: "Mesa ratona", price: "$45.000" },
                    { name: "Sofá 2 cuerpos", price: "$100.000" },
                  ].map((p) => (
                    <div
                      key={p.name}
                      className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] p-3"
                    >
                      <div className="size-12 shrink-0 rounded-lg bg-gradient-to-br from-[#E2E8F0] to-[#CBD5E1]" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{p.name}</div>
                        <div className="text-sm text-[#64748B]">{p.price}</div>
                      </div>
                      <span className="flex size-9 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
                        <ShoppingCart className="size-4" />
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F1F5F9] p-3 text-sm">
                  <span className="text-[#475569]">+2 carritos asistidos hoy</span>
                  <span className="flex items-center gap-1 font-semibold text-[#16A34A]">
                    <BarChart3 className="size-4" /> CTR 40%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Stats band ---------------- */}
        <section className="border-y border-[#E2E8F0] bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px overflow-hidden px-6 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="px-2 py-8 text-center">
                <div className="text-3xl font-bold tracking-tight text-[var(--brand)] tabular-nums">
                  {s.value}
                </div>
                <div className="mt-1 text-sm text-[#64748B]">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- Features ---------------- */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Todo lo que tu tienda necesita para vender más
            </h2>
            <p className="mt-4 text-lg text-[#475569]">
              Una plataforma, tres capacidades que trabajan juntas.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl border border-[#E2E8F0] bg-white p-7 transition-all hover:border-[var(--brand)]/40 hover:shadow-lg"
              >
                <div className="flex size-12 items-center justify-center rounded-xl bg-[var(--brand)]/10 text-[var(--brand)] transition-colors group-hover:bg-[var(--brand)] group-hover:text-white">
                  <Icon className="size-6" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-[#475569]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- Widgets showcase ---------------- */}
        <section id="widgets" className="scroll-mt-20 border-y border-[#E2E8F0] bg-white">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Un catálogo de widgets que crece
              </h2>
              <p className="mt-4 text-lg text-[#475569]">
                Elegí según tu objetivo: vender más, capturar contactos, generar
                confianza o informar mejor.
              </p>
            </div>
            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {WIDGETS.map(({ icon: Icon, name, tag }) => (
                <div
                  key={name}
                  className="flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 transition-colors hover:bg-white hover:shadow-sm"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--brand)] shadow-sm">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{name}</div>
                    <div className="text-xs font-medium text-[#64748B]">{tag}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Andando en 3 pasos
            </h2>
            <p className="mt-4 text-lg text-[#475569]">
              Sin desarrolladores. Sin riesgos para tu tema.
            </p>
          </div>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, desc }, i) => (
              <li key={title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-[var(--brand)] font-bold text-white tabular-nums">
                    {i + 1}
                  </span>
                  <Icon className="size-5 text-[var(--brand)]" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-[#475569]">{desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------------- Final CTA ---------------- */}
        <section className="px-6 pb-20">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#0F172A] px-6 py-16 text-center text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgba(37,99,235,0.35),transparent)]"
            />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Empezá a convertir más hoy
              </h2>
              <p className="mt-4 text-lg text-white/70">
                Conectá tu tienda Tiendanube y publicá tu primer widget en minutos.
              </p>
              <div className="mt-8 flex justify-center">
                <a
                  href={ctaHref}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--cta)] px-7 text-base font-semibold text-white shadow-sm transition-all hover:bg-[var(--cta-hover)] motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {ctaLabel}
                  <ArrowRight className="size-5" />
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-white/60">
                {["Instalación gratuita", "Sin cambios en el tema", "Cancelás cuando quieras"].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-1.5">
                      <Check className="size-4 text-[#22C55E]" />
                      {t}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
              <Blocks className="size-4" />
            </span>
            NubeWidgets
          </div>
          <p className="text-sm text-[#64748B]">
            Compatible con todas las tiendas Tiendanube · Sin cambios en el tema.
          </p>
          <a
            href={ctaHref}
            className="text-sm font-medium text-[var(--brand)] underline-offset-4 hover:underline"
          >
            {loggedIn ? "Ir al panel" : "¿Ya instalaste la app? Reconectá tu tienda"}
          </a>
        </div>
      </footer>
    </div>
  );
}
