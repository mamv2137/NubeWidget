"use client";

import { EventsAreaChart, type ChartDataPoint } from "@/components/ui/chart";

export function MetricsChart({ data }: { data: ChartDataPoint[] }) {
  return <EventsAreaChart data={data} />;
}
