import { and, eq, gte, lte, schema, withStore } from "@nube/db";
import type { MetricsPoint } from "@nube/contracts";

/** Reads daily rollups for a store (optionally a single block) over a date range. */
export async function getMetrics(
  storeId: string,
  opts: { blockInstanceId?: string; from: string; to: string },
): Promise<MetricsPoint[]> {
  return withStore(storeId, async (tx) => {
    const conds = [
      eq(schema.eventRollupsDaily.storeId, storeId),
      gte(schema.eventRollupsDaily.day, opts.from),
      lte(schema.eventRollupsDaily.day, opts.to),
    ];
    if (opts.blockInstanceId) conds.push(eq(schema.eventRollupsDaily.blockInstanceId, opts.blockInstanceId));

    const rows = await tx
      .select({
        day: schema.eventRollupsDaily.day,
        event_type: schema.eventRollupsDaily.eventType,
        count: schema.eventRollupsDaily.count,
      })
      .from(schema.eventRollupsDaily)
      .where(and(...conds));

    return rows as MetricsPoint[];
  });
}

export interface BlockMetricRow {
  blockInstanceId: string;
  /** null when the block instance no longer exists in the DB (hard-deleted). */
  name: string | null;
  definitionKey: string | null;
  /** "active" | "inactive" from the DB enum, or null when the instance was deleted. */
  status: "active" | "inactive" | null;
  views: number;
  clicks: number;
  cartAdds: number;
  ctr: number;
}

/** Per-block aggregate for the metrics dashboard. */
export async function getBlockMetricsBreakdown(
  storeId: string,
  opts: { from: string; to: string },
): Promise<BlockMetricRow[]> {
  return withStore(storeId, async (tx) => {
    const rollups = await tx
      .select({
        blockInstanceId: schema.eventRollupsDaily.blockInstanceId,
        eventType: schema.eventRollupsDaily.eventType,
        count: schema.eventRollupsDaily.count,
      })
      .from(schema.eventRollupsDaily)
      .where(
        and(
          eq(schema.eventRollupsDaily.storeId, storeId),
          gte(schema.eventRollupsDaily.day, opts.from),
          lte(schema.eventRollupsDaily.day, opts.to),
        ),
      );

    // Get block instance names
    const blockIds = [...new Set(rollups.map((r) => r.blockInstanceId))];
    const blocks =
      blockIds.length > 0
        ? await tx
            .select({
              id: schema.blockInstances.id,
              name: schema.blockInstances.name,
              definitionKey: schema.blockInstances.definitionKey,
              status: schema.blockInstances.status,
            })
            .from(schema.blockInstances)
            .where(eq(schema.blockInstances.storeId, storeId))
        : [];

    const blockMap = new Map(blocks.map((b) => [b.id, b]));

    // Aggregate by block
    const agg = new Map<string, { views: number; clicks: number; cartAdds: number }>();
    for (const row of rollups) {
      const entry = agg.get(row.blockInstanceId) ?? { views: 0, clicks: 0, cartAdds: 0 };
      if (row.eventType === "block_viewed") entry.views += row.count;
      if (row.eventType === "block_clicked") entry.clicks += row.count;
      if (row.eventType === "assisted_add_to_cart") entry.cartAdds += row.count;
      agg.set(row.blockInstanceId, entry);
    }

    return Array.from(agg.entries())
      .map(([id, counts]) => {
        const block = blockMap.get(id);
        return {
          blockInstanceId: id,
          name: block?.name ?? null,
          definitionKey: block?.definitionKey ?? null,
          status: block?.status ?? null,
          views: counts.views,
          clicks: counts.clicks,
          cartAdds: counts.cartAdds,
          ctr: counts.views > 0 ? Math.round((counts.clicks / counts.views) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.views - a.views);
  });
}
