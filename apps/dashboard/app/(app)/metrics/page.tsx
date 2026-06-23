import { Eye, MousePointerClick, ShoppingCart, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireStorePage } from "@/lib/session";
import { getBlockMetricsBreakdown, getMetrics, type BlockMetricRow } from "@/lib/metrics-service";
import { MetricsChart } from "./metrics-chart";
import type { ChartDataPoint } from "@/components/ui/chart";

export const dynamic = "force-dynamic";

function StatusBadge({ status }: { status: BlockMetricRow["status"] }) {
  if (status === "active")
    return <Badge variant="outline" className="border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400">Activo</Badge>;
  if (status === "inactive")
    return <Badge variant="outline" className="border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-400">Pausado</Badge>;
  // null → block was hard-deleted
  return <Badge variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)]">Eliminado</Badge>;
}

function dateRange(days: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - days + 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export default async function MetricsPage() {
  const storeId = await requireStorePage();
  const { from, to } = dateRange(30);

  const [points, breakdown] = await Promise.all([
    getMetrics(storeId, { from, to }),
    getBlockMetricsBreakdown(storeId, { from, to }),
  ]);

  // Aggregate totals
  let totalViews = 0, totalClicks = 0, totalCartAdds = 0;
  for (const p of points) {
    if (p.event_type === "block_viewed") totalViews += p.count;
    if (p.event_type === "block_clicked") totalClicks += p.count;
    if (p.event_type === "assisted_add_to_cart") totalCartAdds += p.count;
  }
  const overallCtr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : "0";

  // Build time-series for chart (one entry per day)
  const dayMap = new Map<string, ChartDataPoint>();
  for (const p of points) {
    const entry = dayMap.get(p.day) ?? { date: p.day, views: 0, clicks: 0, cartAdds: 0 };
    if (p.event_type === "block_viewed") entry.views += p.count;
    if (p.event_type === "block_clicked") entry.clicks += p.count;
    if (p.event_type === "assisted_add_to_cart") entry.cartAdds += p.count;
    dayMap.set(p.day, entry);
  }
  // Fill gaps: ensure every day in range is present
  const chartData: ChartDataPoint[] = [];
  const cur = new Date(from);
  const end = new Date(to);
  while (cur <= end) {
    const key = cur.toISOString().slice(0, 10);
    chartData.push(dayMap.get(key) ?? { date: key, views: 0, clicks: 0, cartAdds: 0 });
    cur.setDate(cur.getDate() + 1);
  }

  const KPIs = [
    { label: "Vistas", value: fmt(totalViews), icon: Eye, sub: "block_viewed" },
    { label: "Clics", value: fmt(totalClicks), icon: MousePointerClick, sub: "block_clicked" },
    { label: "Carritos asistidos", value: fmt(totalCartAdds), icon: ShoppingCart, sub: "assisted_add_to_cart" },
    { label: "CTR global", value: `${overallCtr}%`, icon: TrendingUp, sub: "clics / vistas" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Métricas</h1>
        <p className="text-sm text-[var(--muted-foreground)]">Últimos 30 días · todos los widgets</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {KPIs.map(({ label, value, icon: Icon, sub }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm font-medium text-[var(--muted-foreground)]">{label}</CardTitle>
              <Icon className="size-4 text-[var(--muted-foreground)]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value}</div>
              <p className="text-xs text-[var(--muted-foreground)]">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Area chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Eventos por día</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.every((d) => d.views === 0 && d.clicks === 0 && d.cartAdds === 0) ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-[var(--muted-foreground)]">
              Sin datos todavía. Los eventos aparecen aquí cuando los widgets reciben visitas.
            </div>
          ) : (
            <MetricsChart data={chartData} />
          )}
        </CardContent>
      </Card>

      {/* Per-block table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Por widget</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {breakdown.length === 0 ? (
            <p className="px-6 py-4 text-sm text-[var(--muted-foreground)]">Sin actividad en el período.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-[var(--muted-foreground)]">
                    <th className="px-6 py-3 font-medium">Widget</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 font-medium text-right">Vistas</th>
                    <th className="px-4 py-3 font-medium text-right">Clics</th>
                    <th className="px-4 py-3 font-medium text-right">CTR</th>
                    <th className="px-4 py-3 font-medium text-right">Carritos</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.map((row) => (
                    <tr key={row.blockInstanceId} className="border-b last:border-0 hover:bg-[var(--muted)]/40">
                      <td className="px-6 py-3">
                        {row.name ? (
                          <div className="font-medium">{row.name}</div>
                        ) : (
                          <div className="font-mono text-xs text-[var(--muted-foreground)]">{row.blockInstanceId.slice(0, 8)}…</div>
                        )}
                        {row.definitionKey && (
                          <div className="text-xs text-[var(--muted-foreground)]">{row.definitionKey}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmt(row.views)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmt(row.clicks)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={
                            row.ctr >= 10
                              ? "text-green-600"
                              : row.ctr >= 5
                                ? "text-yellow-600"
                                : "text-[var(--muted-foreground)]"
                          }
                        >
                          {row.ctr}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmt(row.cartAdds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
