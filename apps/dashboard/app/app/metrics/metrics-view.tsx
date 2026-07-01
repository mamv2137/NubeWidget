"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  DollarSign,
  Package,
  Receipt,
  ShoppingBasket,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SalesAreaChart } from "@/components/ui/chart";
import type {
  BlockMetricRow,
  CommerceMetrics,
  OrderStatusRow,
  SalesDayPoint,
} from "@/lib/metrics-service";

const RANGES = [
  { value: 7, label: "7 días" },
  { value: 30, label: "30 días" },
  { value: 90, label: "90 días" },
];

const STATUS_LABEL: Record<string, string> = {
  paid: "Pagado",
  pending: "Pendiente",
  authorized: "Autorizado",
  refunded: "Reembolsado",
  voided: "Anulado",
  abandoned: "Abandonado",
  unknown: "Sin estado",
};

const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 0 }).format(cents / 100);
  } catch {
    return `${currency} ${(cents / 100).toFixed(0)}`;
  }
}

function num(n: number): string {
  return new Intl.NumberFormat("es-AR").format(n);
}

function EmptyState({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="flex h-[260px] flex-col items-center justify-center gap-1 text-center">
      <BarChart3 className="size-8 text-[var(--muted-foreground)] opacity-40" />
      <p className="text-sm font-medium text-[var(--muted-foreground)]">{message}</p>
      {hint && <p className="text-xs text-[var(--muted-foreground)]">{hint}</p>}
    </div>
  );
}

interface Props {
  range: number;
  currency: string;
  kpis: CommerceMetrics;
  salesByDay: SalesDayPoint[];
  statusBreakdown: OrderStatusRow[];
  widgets: BlockMetricRow[];
  assistedByWidget: { blockInstanceId: string; revenueCents: number }[];
}

export function MetricsView({ range, currency, kpis, salesByDay, statusBreakdown, widgets, assistedByWidget }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const setRange = useCallback(
    (value: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("range", String(value));
      router.push(`/app/metrics?${params.toString()}`);
    },
    [router, searchParams],
  );

  const hasSales = salesByDay.some((d) => d.revenueCents > 0);
  const assistedMap = new Map(assistedByWidget.map((w) => [w.blockInstanceId, w.revenueCents]));

  const KPIS = [
    { label: "Ventas totales", value: money(kpis.revenueCents, currency), icon: DollarSign },
    { label: "Unidades vendidas", value: num(kpis.unitsSold), icon: ShoppingBasket },
    { label: "Pedidos pagados", value: num(kpis.paidOrders), icon: Receipt },
    { label: "Ticket promedio", value: money(kpis.aovCents, currency), icon: TrendingUp },
    { label: "Productos / pedido", value: kpis.productsPerOrder.toFixed(1), icon: Package },
  ];

  // Revenue per weekday, derived from the daily series (no extra query).
  const weekdayTotals = Array.from({ length: 7 }, () => 0);
  for (const d of salesByDay) {
    const wd = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    weekdayTotals[wd]! += d.revenueCents;
  }
  const maxWeekday = Math.max(1, ...weekdayTotals);

  const salesChartData = salesByDay.map((d) => ({ date: d.date, revenue: d.revenueCents / 100 }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Rendimiento de tu tienda: ventas, pagos y aporte de cada widget.
          </p>
        </div>
        <div className="inline-flex rounded-lg border p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              aria-pressed={range === r.value}
              className={`rounded-md px-3 py-1 text-sm font-medium transition-colors cursor-pointer ${
                range === r.value
                  ? "bg-[var(--accent)] text-[var(--foreground)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {KPIS.map(({ label, value, icon: Icon }) => (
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

      <Tabs defaultValue="ventas">
        <TabsList>
          <TabsTrigger value="ventas">Ventas</TabsTrigger>
          <TabsTrigger value="pagos">Pagos</TabsTrigger>
          <TabsTrigger value="widgets">Widgets</TabsTrigger>
        </TabsList>

        {/* ---------------- Ventas ---------------- */}
        <TabsContent value="ventas" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ventas por día</CardTitle>
            </CardHeader>
            <CardContent>
              {hasSales ? (
                <SalesAreaChart data={salesChartData} currency={currency} />
              ) : (
                <EmptyState
                  message="Sin ventas en este período"
                  hint="Las ventas aparecen acá cuando tu tienda registra pedidos pagados."
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ventas por día de semana</CardTitle>
            </CardHeader>
            <CardContent>
              {hasSales ? (
                <div className="space-y-2">
                  {weekdayTotals.map((total, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-10 text-xs text-[var(--muted-foreground)]">{WEEKDAYS[i]}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--muted)]">
                        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${(total / maxWeekday) * 100}%` }} />
                      </div>
                      <span className="w-24 text-right text-xs tabular-nums text-[var(--muted-foreground)]">
                        {money(total, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="Sin datos" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---------------- Pagos ---------------- */}
        <TabsContent value="pagos">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Estado de pedidos</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {statusBreakdown.length === 0 ? (
                <p className="px-6 py-4 text-sm text-[var(--muted-foreground)]">Sin pedidos en el período.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-[var(--muted-foreground)]">
                      <th className="px-6 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Pedidos</th>
                      <th className="px-4 py-3 text-right font-medium">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statusBreakdown.map((s) => (
                      <tr key={s.status} className="border-b last:border-0">
                        <td className="px-6 py-3">
                          <Badge variant={s.status === "paid" ? "success" : "muted"}>
                            {STATUS_LABEL[s.status] ?? s.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{num(s.orders)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{money(s.revenueCents, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---------------- Widgets ---------------- */}
        <TabsContent value="widgets">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Aporte por widget</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {widgets.length === 0 ? (
                <p className="px-6 py-4 text-sm text-[var(--muted-foreground)]">
                  Sin actividad de widgets en el período.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-[var(--muted-foreground)]">
                        <th className="px-6 py-3 font-medium">Widget</th>
                        <th className="px-4 py-3 text-right font-medium">Vistas</th>
                        <th className="px-4 py-3 text-right font-medium">Clics</th>
                        <th className="px-4 py-3 text-right font-medium">CTR</th>
                        <th className="px-4 py-3 text-right font-medium">Carritos</th>
                        <th className="px-4 py-3 text-right font-medium">Ventas asistidas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {widgets.map((row) => (
                        <tr key={row.blockInstanceId} className="border-b last:border-0 hover:bg-[var(--muted)]/40">
                          <td className="px-6 py-3">
                            {row.name ? (
                              <div className="font-medium">{row.name}</div>
                            ) : (
                              <div className="font-mono text-xs text-[var(--muted-foreground)]">
                                {row.blockInstanceId.slice(0, 8)}…
                              </div>
                            )}
                            {row.definitionKey && (
                              <div className="text-xs text-[var(--muted-foreground)]">{row.definitionKey}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{num(row.views)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{num(row.clicks)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{row.ctr}%</td>
                          <td className="px-4 py-3 text-right tabular-nums">{num(row.cartAdds)}</td>
                          <td className="px-4 py-3 text-right font-medium tabular-nums">
                            {money(assistedMap.get(row.blockInstanceId) ?? 0, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            Las ventas asistidas son una estimación (último toque por producto, ventana de 7 días).
          </p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
