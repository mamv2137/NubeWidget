import { requireStorePage } from "@/lib/session";
import { getStoreInfo } from "@/lib/store-service";
import {
  getAssistedRevenue,
  getBlockMetricsBreakdown,
  getCommerceMetrics,
  getOrderStatusBreakdown,
  getSalesByDay,
} from "@/lib/metrics-service";
import { MetricsView } from "./metrics-view";

export const dynamic = "force-dynamic";

const ALLOWED_RANGES = [7, 30, 90];

function dateRange(days: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - days + 1);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export default async function MetricsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const storeId = await requireStorePage();
  const { range: rangeParam } = await searchParams;
  const range = ALLOWED_RANGES.includes(Number(rangeParam)) ? Number(rangeParam) : 30;
  const { from, to } = dateRange(range);

  const [store, kpis, salesByDay, statusBreakdown, widgets, assisted] = await Promise.all([
    getStoreInfo(storeId),
    getCommerceMetrics(storeId, { from, to }),
    getSalesByDay(storeId, { from, to }),
    getOrderStatusBreakdown(storeId, { from, to }),
    getBlockMetricsBreakdown(storeId, { from, to }),
    getAssistedRevenue(storeId, { from, to }),
  ]);

  return (
    <MetricsView
      range={range}
      currency={store?.currency ?? "ARS"}
      kpis={kpis}
      salesByDay={salesByDay}
      statusBreakdown={statusBreakdown}
      widgets={widgets}
      assistedByWidget={assisted.byWidget.map((w) => ({
        blockInstanceId: w.blockInstanceId,
        revenueCents: w.revenueCents,
      }))}
    />
  );
}
