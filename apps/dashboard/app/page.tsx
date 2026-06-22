import { redirect } from "next/navigation";
import { Blocks, ShoppingBag, BarChart3, Zap, ArrowRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getStoreSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: Blocks,
    title: "Widgets de conversión",
    desc: "Cross-sell, FAQs, banners y más — sin tocar código del tema.",
  },
  {
    icon: BarChart3,
    title: "Métricas en tiempo real",
    desc: "Vistas, clics y carritos asistidos por cada bloque.",
  },
  {
    icon: Zap,
    title: "Automatizaciones",
    desc: "Dispará acciones según el comportamiento de tus visitas.",
  },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ install?: string }>;
}) {
  const { install } = await searchParams;
  const storeId = await getStoreSession();
  if (storeId && install !== "error") redirect("/blocks");

  return (
    <div className="flex min-h-dvh">
      {/* Left — brand panel (hidden on small screens) */}
      <div className="hidden flex-col justify-between bg-[var(--foreground)] p-10 text-[var(--background)] lg:flex lg:w-1/2">
        <div className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Blocks className="size-5" />
          NubeWidgets
        </div>

        <div className="space-y-8">
          <div className="space-y-3">
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Convertí visitas en ventas con widgets inteligentes.
            </h1>
            <p className="text-base opacity-70">
              Instalá la app en tu Tiendanube y empezá a personalizar la
              experiencia de compra en minutos.
            </p>
          </div>

          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3">
                <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                  <Icon className="size-4" />
                </div>
                <div>
                  <div className="font-medium">{title}</div>
                  <div className="text-sm opacity-60">{desc}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs opacity-40">
          Compatible con todas las tiendas Tiendanube. Sin cambios en el tema.
        </p>
      </div>

      {/* Right — connect panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm space-y-8">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 text-lg font-semibold tracking-tight lg:hidden">
            <Blocks className="size-5" />
            NubeWidgets
          </div>

          <div className="space-y-2">
            <div className="flex size-12 items-center justify-center rounded-xl border bg-[var(--muted)]">
              <ShoppingBag className="size-6 text-[var(--muted-foreground)]" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Conectar tienda</h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Autorizá NubeWidgets en tu panel de Tiendanube para continuar.
            </p>
          </div>

          {install === "error" && (
            <div className="flex items-start gap-2 rounded-md border border-[var(--destructive)]/30 bg-[var(--destructive)]/5 p-3 text-sm text-[var(--destructive)]">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>Hubo un problema durante la instalación. Intentá de nuevo.</span>
            </div>
          )}

          <div className="space-y-3">
            <Button asChild size="lg" className="w-full gap-2">
              <a href="/api/auth/install">
                Conectar con Tiendanube
                <ArrowRight className="size-4" />
              </a>
            </Button>
            <p className="text-center text-xs text-[var(--muted-foreground)]">
              Al continuar, se abrirá la pantalla de autorización de Tiendanube.
            </p>
          </div>

          <p className="text-center text-xs text-[var(--muted-foreground)]">
            ¿Ya instalaste la app y no podés entrar?{" "}
            <a href="/api/auth/install" className="underline underline-offset-2 hover:text-[var(--foreground)]">
              Reconectá tu tienda
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
