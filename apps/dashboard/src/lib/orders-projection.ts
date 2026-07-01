import { eq, schema, sql, withStore } from "@nube/db";
import type { Transaction } from "@nube/db";
import { listOrders, TiendanubeApiError, type TiendanubeClient, type TnOrder } from "@nube/tiendanube";

/**
 * Pure order projection + widget attribution. No Next/request dependencies, so it can run
 * from server routes, the webhook handler, or a standalone backfill script.
 *
 * Attribution model (estimate): product-level, last-touch, fixed window. For each line item,
 * the most recent `assisted_add_to_cart` event for the same product (the product actually
 * added — `props.product_id`, falling back to the page product) within
 * ATTRIBUTION_WINDOW_DAYS before the order date credits that widget. TN orders don't carry
 * our visitor/session id, so this is a store-wide product+time heuristic, not 1:1 tracking.
 */
const ATTRIBUTION_WINDOW_DAYS = 7;

function toCents(v?: string | number | null): number {
  if (v == null) return 0;
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function toInt(v?: string | number | null, fallback = 1): number {
  if (v == null) return fallback;
  const n = typeof v === "number" ? v : parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

interface ParsedItem {
  tnProductId: string | null;
  tnVariantId: string | null;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

function parseItems(order: TnOrder): ParsedItem[] {
  return (order.products ?? []).map((p) => {
    const quantity = toInt(p.quantity);
    const unitPriceCents = toCents(p.price);
    return {
      tnProductId: p.product_id != null ? String(p.product_id) : null,
      tnVariantId: p.variant_id != null ? String(p.variant_id) : null,
      quantity,
      unitPriceCents,
      lineTotalCents: unitPriceCents * quantity,
    };
  });
}

/**
 * For the given products, returns the widget (block_instance_id) that last assisted each one
 * within the attribution window before `placedAt`. Runs inside an existing tenant transaction.
 */
async function attributionMap(
  tx: Transaction,
  storeId: string,
  productIds: string[],
  placedAt: Date,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (productIds.length === 0) return map;

  const windowStart = new Date(placedAt.getTime() - ATTRIBUTION_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const rows = (await tx.execute(sql`
    SELECT DISTINCT ON (product_key) product_key, block_instance_id
    FROM (
      SELECT
        COALESCE(props->>'product_id', product_id) AS product_key,
        block_instance_id,
        occurred_at
      FROM events_raw
      WHERE store_id = ${storeId}
        AND type = 'assisted_add_to_cart'
        AND occurred_at <= ${placedAt}
        AND occurred_at >= ${windowStart}
        AND COALESCE(props->>'product_id', product_id) = ANY(${productIds})
    ) s
    ORDER BY product_key, occurred_at DESC
  `)) as unknown as Array<{ product_key: string; block_instance_id: string }>;

  for (const r of rows) {
    if (r.product_key && r.block_instance_id) map.set(r.product_key, r.block_instance_id);
  }
  return map;
}

/**
 * Upserts one Tiendanube order (idempotent by store + tn_order_id) and replaces its line
 * items with freshly-attributed ones. Pure projection: no network — the order detail is
 * provided by the caller (webhook sync or backfill).
 */
export async function projectOrder(storeId: string, order: TnOrder): Promise<void> {
  const placedAt = order.created_at ? new Date(order.created_at) : new Date();
  const items = parseItems(order);

  await withStore(storeId, async (tx) => {
    const upserted = await tx
      .insert(schema.orders)
      .values({
        storeId,
        tnOrderId: String(order.id),
        number: order.number != null ? String(order.number) : null,
        currency: order.currency ?? "ARS",
        totalCents: toCents(order.total),
        paymentStatus: order.payment_status ?? null,
        status: order.status ?? null,
        placedAt,
        raw: order as unknown as Record<string, unknown>,
      })
      .onConflictDoUpdate({
        target: [schema.orders.storeId, schema.orders.tnOrderId],
        set: {
          number: order.number != null ? String(order.number) : null,
          currency: order.currency ?? "ARS",
          totalCents: toCents(order.total),
          paymentStatus: order.payment_status ?? null,
          status: order.status ?? null,
          placedAt,
          raw: order as unknown as Record<string, unknown>,
        },
      })
      .returning({ id: schema.orders.id });

    const orderId = upserted[0]!.id;

    // Re-sync line items from scratch so repeated webhooks/backfills stay consistent.
    await tx.delete(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
    if (items.length === 0) return;

    const productIds = [...new Set(items.map((i) => i.tnProductId).filter((x): x is string => !!x))];
    const attribution = await attributionMap(tx, storeId, productIds, placedAt);
    const now = new Date();

    await tx.insert(schema.orderItems).values(
      items.map((it) => {
        const blockId = it.tnProductId ? attribution.get(it.tnProductId) : undefined;
        return {
          storeId,
          orderId,
          tnProductId: it.tnProductId,
          tnVariantId: it.tnVariantId,
          quantity: it.quantity,
          unitPriceCents: it.unitPriceCents,
          lineTotalCents: it.lineTotalCents,
          attributedBlockInstanceId: blockId ?? null,
          attributedAt: blockId ? now : null,
        };
      }),
    );
  });
}

export interface BackfillResult {
  processed: number;
  pages: number;
}

/**
 * Pages the Tiendanube orders API for `storeId` (using the provided client) and projects each
 * order. Pages are capped to avoid runaway loops; widen the range or raise the cap for very
 * large catalogs.
 */
export async function runBackfill(
  storeId: string,
  client: TiendanubeClient,
  opts: { from?: string; to?: string; perPage?: number; maxPages?: number } = {},
): Promise<BackfillResult> {
  const perPage = opts.perPage ?? 200;
  const maxPages = opts.maxPages ?? 50;
  const createdAtMin = opts.from ? `${opts.from}T00:00:00Z` : undefined;
  const createdAtMax = opts.to ? `${opts.to}T23:59:59Z` : undefined;

  let processed = 0;
  let page = 1;
  for (; page <= maxPages; page++) {
    let orders: TnOrder[];
    try {
      orders = await listOrders(client, { createdAtMin, createdAtMax, page, perPage });
    } catch (err) {
      // Tiendanube returns 404 ("Last page is N") when requesting a page past the end —
      // including page 1 when the store has no orders. Treat as "no more results".
      if (err instanceof TiendanubeApiError && err.status === 404) break;
      throw err;
    }
    if (orders.length === 0) break;
    for (const order of orders) {
      await projectOrder(storeId, order);
      processed++;
    }
    if (orders.length < perPage) break;
  }

  return { processed, pages: page };
}
