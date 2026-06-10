"use client";

import { useEffect, useState } from "react";
import type { StorefrontEventType } from "@nube/contracts";
import { api } from "@/lib/client";

const LABELS: Record<StorefrontEventType, string> = {
  block_viewed: "Vistas",
  block_clicked: "Clicks",
  block_submitted: "Envíos",
  assisted_add_to_cart: "Add-to-cart",
};
const ORDER: StorefrontEventType[] = ["block_viewed", "block_clicked", "block_submitted", "assisted_add_to_cart"];

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Compact 30-day metrics for a single block, read from rollups. */
export function BlockMetrics({ blockId }: { blockId: string }) {
  const [totals, setTotals] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    const to = new Date();
    const from = new Date(to.getTime() - 29 * 86400_000);
    api
      .metrics({ block_instance_id: blockId, from: ymd(from), to: ymd(to) })
      .then((r) => {
        const acc: Record<string, number> = {};
        for (const p of r.points) acc[p.event_type] = (acc[p.event_type] ?? 0) + p.count;
        setTotals(acc);
      })
      .catch(() => setTotals({}));
  }, [blockId]);

  return (
    <div className="mx-auto mt-6 w-full max-w-xl">
      <p className="mb-2 text-xs font-medium text-[var(--muted-foreground)]">Métricas · últimos 30 días</p>
      <div className="grid grid-cols-4 gap-2">
        {ORDER.map((t) => (
          <div key={t} className="rounded-lg border bg-[var(--card)] p-3 text-center">
            <div className="text-lg font-semibold tabular-nums">{totals ? (totals[t] ?? 0) : "—"}</div>
            <div className="text-[11px] text-[var(--muted-foreground)]">{LABELS[t]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
