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
