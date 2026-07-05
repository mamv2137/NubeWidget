import { getStoreSession } from "@/lib/session";
import { Hero } from "@/components/marketing/hero";

export const dynamic = "force-dynamic";

/**
 * Landing v2 (preview en /landing).
 *
 * Server component: conserva la lógica de sesión de la landing actual
 * (getStoreSession → CTA a /app o a instalar). La paleta VERDE + neutra se
 * scopea localmente en el wrapper vía CSS vars inline — no toca los tokens del
 * dashboard. Cuando la estructura completa esté aprobada, esto reemplaza a "/".
 */
export default async function LandingV2() {
  // Landing pública: nunca debe caerse por la sesión/DB. Si falla, queda
  // deslogueada (estado por defecto para un visitante nuevo).
  const storeId = await getStoreSession().catch(() => null);
  const loggedIn = !!storeId;
  const ctaHref = loggedIn ? "/app" : "/api/auth/install";
  const ctaLabel = loggedIn ? "Ir al panel" : "Conectar con Tiendanube";

  return (
    <div
      className={[
        "min-h-dvh font-[family-name:var(--font-sans)] antialiased",
        // Paleta verde + neutra (scopeada a la landing)
        "[--brand:#1D9E75] [--brand-hover:#178A66] [--brand-soft:#ECFBF4] [--brand-ink:#0B5B42]",
        "[--ink:#0A0A0A] [--ink-muted:#525252] [--line:#E7E7E4] [--bg:#FFFFFF] [--bg-soft:#FAFAF8]",
        "bg-[var(--bg)] text-[var(--ink)]",
      ].join(" ")}
    >
      {/* ---------------- Nav ---------------- */}
      <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur supports-[backdrop-filter]:bg-[var(--bg)]/70">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <a
            href="#top"
            className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight"
          >
            <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--brand)] text-sm font-bold text-white">
              N
            </span>
            Nube
          </a>
          <div className="hidden items-center gap-8 text-sm font-medium text-[var(--ink-muted)] md:flex">
            <a href="#como-funciona" className="transition-colors hover:text-[var(--ink)]">
              Cómo funciona
            </a>
            <a href="#features" className="transition-colors hover:text-[var(--ink)]">
              Funciones
            </a>
            <a href="#precios" className="transition-colors hover:text-[var(--ink)]">
              Precios
            </a>
          </div>
          <a
            href={ctaHref}
            className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--brand)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-hover)]"
          >
            {loggedIn ? "Ir al panel" : "Conectar tienda"}
          </a>
        </nav>
      </header>

      <main id="top">
        <Hero ctaHref={ctaHref} ctaLabel={ctaLabel} />
      </main>
    </div>
  );
}
