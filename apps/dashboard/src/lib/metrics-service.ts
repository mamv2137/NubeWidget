import { and, eq, gte, isNotNull, lte, schema, sql, withStore } from "@nube/db";
import type { Transaction } from "@nube/db";
import type { MetricsPoint } from "@nube/contracts";

function rangeToDates(from: string, to: string): { fromDate: Date; toDate: Date } {
  return {
    fromDate: new Date(`${from}T00:00:00.000Z`),
    toDate: new Date(`${to}T23:59:59.999Z`),
  };
}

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

/* ----------------------------------------------------------- commerce -- */

export interface CommerceMetrics {
  /** revenue from PAID orders, in cents. */
  revenueCents: number;
  paidOrders: number;
  totalOrders: number;
  /** average paid order value, in cents. */
  aovCents: number;
  /** total units across paid orders. */
  unitsSold: number;
  /** average units per paid order (1 decimal). */
  productsPerOrder: number;
}

/** Store-level commerce KPIs from the local order projection (fed by webhooks). */
export async function getCommerceMetrics(
  storeId: string,
  opts: { from: string; to: string },
): Promise<CommerceMetrics> {
  const { fromDate, toDate } = rangeToDates(opts.from, opts.to);
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .select({
        revenueCents: sql<string>`coalesce(sum(${schema.orders.totalCents}) filter (where ${schema.orders.paymentStatus} = 'paid'), 0)`,
        paidOrders: sql<string>`count(*) filter (where ${schema.orders.paymentStatus} = 'paid')`,
        totalOrders: sql<string>`count(*)`,
      })
      .from(schema.orders)
      .where(
        and(
          eq(schema.orders.storeId, storeId),
          gte(schema.orders.placedAt, fromDate),
          lte(schema.orders.placedAt, toDate),
        ),
      );

    const unitRows = await tx
      .select({
        units: sql<string>`coalesce(sum(${schema.orderItems.quantity}), 0)`,
      })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orderItems.orderId, schema.orders.id))
      .where(
        and(
          eq(schema.orderItems.storeId, storeId),
          eq(schema.orders.paymentStatus, "paid"),
          gte(schema.orders.placedAt, fromDate),
          lte(schema.orders.placedAt, toDate),
        ),
      );

    const r = rows[0];
    const revenueCents = Number(r?.revenueCents ?? 0);
    const paidOrders = Number(r?.paidOrders ?? 0);
    const totalOrders = Number(r?.totalOrders ?? 0);
    const unitsSold = Number(unitRows[0]?.units ?? 0);
    return {
      revenueCents,
      paidOrders,
      totalOrders,
      aovCents: paidOrders > 0 ? Math.round(revenueCents / paidOrders) : 0,
      unitsSold,
      productsPerOrder: paidOrders > 0 ? Math.round((unitsSold / paidOrders) * 10) / 10 : 0,
    };
  });
}

export interface SalesDayPoint {
  /** YYYY-MM-DD */
  date: string;
  revenueCents: number;
  orders: number;
}

/** Daily paid revenue + order count, gap-filled across the range (for the sales chart). */
export async function getSalesByDay(
  storeId: string,
  opts: { from: string; to: string },
): Promise<SalesDayPoint[]> {
  const { fromDate, toDate } = rangeToDates(opts.from, opts.to);
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .select({
        day: sql<string>`to_char(${schema.orders.placedAt}, 'YYYY-MM-DD')`,
        revenueCents: sql<string>`coalesce(sum(${schema.orders.totalCents}), 0)`,
        orders: sql<string>`count(*)`,
      })
      .from(schema.orders)
      .where(
        and(
          eq(schema.orders.storeId, storeId),
          eq(schema.orders.paymentStatus, "paid"),
          gte(schema.orders.placedAt, fromDate),
          lte(schema.orders.placedAt, toDate),
        ),
      )
      .groupBy(sql`to_char(${schema.orders.placedAt}, 'YYYY-MM-DD')`);

    const byDay = new Map(rows.map((r) => [r.day, r]));
    const out: SalesDayPoint[] = [];
    const cur = new Date(opts.from);
    const end = new Date(opts.to);
    while (cur <= end) {
      const key = cur.toISOString().slice(0, 10);
      const hit = byDay.get(key);
      out.push({
        date: key,
        revenueCents: hit ? Number(hit.revenueCents) : 0,
        orders: hit ? Number(hit.orders) : 0,
      });
      cur.setDate(cur.getDate() + 1);
    }
    return out;
  });
}

export interface OrderStatusRow {
  status: string;
  orders: number;
  revenueCents: number;
}

/** Order count + revenue grouped by Tiendanube payment_status (for the Payments tab). */
export async function getOrderStatusBreakdown(
  storeId: string,
  opts: { from: string; to: string },
): Promise<OrderStatusRow[]> {
  const { fromDate, toDate } = rangeToDates(opts.from, opts.to);
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .select({
        status: sql<string>`coalesce(${schema.orders.paymentStatus}, 'unknown')`,
        orders: sql<string>`count(*)`,
        revenueCents: sql<string>`coalesce(sum(${schema.orders.totalCents}), 0)`,
      })
      .from(schema.orders)
      .where(
        and(
          eq(schema.orders.storeId, storeId),
          gte(schema.orders.placedAt, fromDate),
          lte(schema.orders.placedAt, toDate),
        ),
      )
      .groupBy(sql`coalesce(${schema.orders.paymentStatus}, 'unknown')`);

    return rows
      .map((r) => ({ status: r.status, orders: Number(r.orders), revenueCents: Number(r.revenueCents) }))
      .sort((a, b) => b.revenueCents - a.revenueCents);
  });
}

/* ------------------------------------------------- assisted revenue -- */

export interface AssistedRevenueWidget {
  blockInstanceId: string;
  name: string | null;
  revenueCents: number;
  orders: number;
}

export interface AssistedRevenue {
  /** total revenue (cents) from paid order lines attributed to a widget. */
  assistedRevenueCents: number;
  /** distinct paid orders that contain at least one attributed line. */
  assistedOrders: number;
  byWidget: AssistedRevenueWidget[];
}

/** Revenue attributed to widgets via `assisted_add_to_cart` (estimate). Paid orders only. */
export async function getAssistedRevenue(
  storeId: string,
  opts: { from: string; to: string },
): Promise<AssistedRevenue> {
  const { fromDate, toDate } = rangeToDates(opts.from, opts.to);
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .select({
        blockInstanceId: schema.orderItems.attributedBlockInstanceId,
        revenueCents: sql<string>`coalesce(sum(${schema.orderItems.lineTotalCents}), 0)`,
        orders: sql<string>`count(distinct ${schema.orderItems.orderId})`,
      })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orderItems.orderId, schema.orders.id))
      .where(
        and(
          eq(schema.orderItems.storeId, storeId),
          isNotNull(schema.orderItems.attributedBlockInstanceId),
          eq(schema.orders.paymentStatus, "paid"),
          gte(schema.orders.placedAt, fromDate),
          lte(schema.orders.placedAt, toDate),
        ),
      )
      .groupBy(schema.orderItems.attributedBlockInstanceId);

    const names = await widgetNames(
      tx,
      storeId,
      rows.map((r) => r.blockInstanceId).filter((x): x is string => !!x),
    );

    const byWidget: AssistedRevenueWidget[] = rows
      .filter((r) => r.blockInstanceId)
      .map((r) => ({
        blockInstanceId: r.blockInstanceId!,
        name: names.get(r.blockInstanceId!) ?? null,
        revenueCents: Number(r.revenueCents),
        orders: Number(r.orders),
      }))
      .sort((a, b) => b.revenueCents - a.revenueCents);

    return {
      assistedRevenueCents: byWidget.reduce((s, w) => s + w.revenueCents, 0),
      assistedOrders: byWidget.reduce((s, w) => s + w.orders, 0),
      byWidget,
    };
  });
}

async function widgetNames(
  tx: Transaction,
  storeId: string,
  ids: string[],
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows = await tx
    .select({ id: schema.blockInstances.id, name: schema.blockInstances.name })
    .from(schema.blockInstances)
    .where(eq(schema.blockInstances.storeId, storeId));
  const wanted = new Set(ids);
  const map = new Map<string, string>();
  for (const r of rows) if (wanted.has(r.id)) map.set(r.id, r.name);
  return map;
}
