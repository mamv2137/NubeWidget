import Link from "next/link";
import {
  Blocks,
  BarChart3,
  Workflow,
  Plus,
  ArrowRight,
  Eye,
  MousePointerClick,
  ShoppingCart,
  TriangleAlert,
  DollarSign,
  Receipt,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireStorePage } from "@/lib/session";
import { getStoreInfo } from "@/lib/store-service";
import { listInstances } from "@/lib/blocks-service";
import { getMetrics, getCommerceMetrics, getAssistedRevenue } from "@/lib/metrics-service";

export const dynamic = "force-dynamic";

function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return `${currency} ${(cents / 100).toFixed(0)}`;
  }
}

function dateRange(days: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - days + 1);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

const SHORTCUTS = [
  {
    href: "/app/widgets",
    icon: Blocks,
    title: "Widgets",
    desc: "Creá y configurá los widgets de tu tienda.",
  },
  {
    href: "/app/metrics",
    icon: BarChart3,
    title: "Métricas",
    desc: "Vistas, clics y carritos asistidos por widget.",
  },
  {
    href: "/app/automations",
    icon: Workflow,
    title: "Automatizaciones",
    desc: "Acciones que reaccionan a tus visitas.",
  },
];

export default async function OverviewPage() {
  const storeId = await requireStorePage();
  const { from, to } = dateRange(30);

  const [store, instances, points, commerce, assisted] = await Promise.all([
    getStoreInfo(storeId),
    listInstances(storeId),
    getMetrics(storeId, { from, to }),
    getCommerceMetrics(storeId, { from, to }),
    getAssistedRevenue(storeId, { from, to }),
  ]);

  const total = instances.length;
  const active = instances.filter((i) => i.status === "active").length;
  const missingPlacement = instances.filter((i) => !i.hasPlacement).length;

  let views = 0;
  let clicks = 0;
  let cartAdds = 0;
  for (const p of points) {
    if (p.event_type === "block_viewed") views += p.count;
    if (p.event_type === "block_clicked") clicks += p.count;
    if (p.event_type === "assisted_add_to_cart") cartAdds += p.count;
  }

  const storeName = store?.name?.trim() || store?.domain || "tu tienda";
  const currency = store?.currency ?? "ARS";

  const COMMERCE_KPIS = [
    { label: "Ingresos (30 días)", value: money(commerce.revenueCents, currency), icon: DollarSign },
    { label: "Órdenes pagadas", value: fmt(commerce.paidOrders), icon: Receipt },
    { label: "Ticket promedio", value: money(commerce.aovCents, currency), icon: TrendingUp },
    {
      label: "Ingresos asistidos",
      value: money(assisted.assistedRevenueCents, currency),
      icon: Sparkles,
      hint: "estimado",
    },
  ];

  const WIDGET_KPIS = [
    { label: "Widgets activos", value: `${active}/${total}`, icon: Blocks },
    { label: "Vistas (30 días)", value: fmt(views), icon: Eye },
    { label: "Clics (30 días)", value: fmt(clicks), icon: MousePointerClick },
    { label: "Carritos asistidos", value: fmt(cartAdds), icon: ShoppingCart },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hola, {storeName}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Resumen de tus widgets y su rendimiento de los últimos 30 días.
          </p>
        </div>
        <Button asChild>
          <Link href="/app/widgets/new">
            <Plus className="size-4" /> Nuevo widget
          </Link>
        </Button>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Tu tienda</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {COMMERCE_KPIS.map(({ label, value, icon: Icon, hint }) => (
            <Card key={label}>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-sm font-medium text-[var(--muted-foreground)]">{label}</CardTitle>
                <Icon className="size-4 text-[var(--muted-foreground)]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">{value}</div>
                {hint && <p className="text-xs text-[var(--muted-foreground)]">{hint}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Tus widgets</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {WIDGET_KPIS.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-sm font-medium text-[var(--muted-foreground)]">{label}</CardTitle>
                <Icon className="size-4 text-[var(--muted-foreground)]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">{value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {total === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-[var(--muted-foreground)]">
              Todavía no creaste ningún widget. Empezá con el primero en menos de 5 minutos.
            </p>
            <Button asChild>
              <Link href="/app/widgets/new">
                <Plus className="size-4" /> Crear mi primer widget
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        missingPlacement > 0 && (
          <Link
            href="/app/widgets"
            className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 transition-colors hover:bg-amber-100"
          >
            <TriangleAlert className="size-4 shrink-0" />
            <span className="flex-1">
              {missingPlacement === 1
                ? "1 widget no tiene una ubicación configurada y no se muestra en tu tienda."
                : `${missingPlacement} widgets no tienen ubicación configurada y no se muestran en tu tienda.`}
            </span>
            <ArrowRight className="size-4 shrink-0" />
          </Link>
        )
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Accesos rápidos</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {SHORTCUTS.map(({ href, icon: Icon, title, desc }) => (
            <Link key={href} href={href} className="group">
              <Card className="h-full transition-all group-hover:border-[var(--ring)] group-hover:shadow-md">
                <CardHeader>
                  <div className="flex size-10 items-center justify-center rounded-lg bg-[var(--muted)] text-[var(--foreground)]">
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="mt-3 flex items-center gap-1 text-base">
                    {title}
                    <ArrowRight className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
                  </CardTitle>
                  <CardDescription>{desc}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {active > 0 && (
        <p className="text-xs text-[var(--muted-foreground)]">
          <Badge variant="success" className="mr-2">{active} activo{active === 1 ? "" : "s"}</Badge>
          Mostrándose en {storeName} ahora mismo.
        </p>
      )}
    </div>
  );
}
