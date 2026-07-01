import { getOrder } from "@nube/tiendanube";
import { getStoreClient } from "./tiendanube-client";
import { projectOrder, runBackfill, type BackfillResult } from "./orders-projection";

/**
 * I/O wiring around the pure order projection (see orders-projection.ts): resolves the
 * store's Tiendanube client, fetches order detail, and delegates the upsert + attribution.
 */

/**
 * Fetches one order's detail from Tiendanube and projects it. Throws on API/DB errors — the
 * caller (webhook) decides how to handle/log without breaking the ack.
 */
export async function syncOrder(storeId: string, tnOrderId: string): Promise<void> {
  const { client } = await getStoreClient(storeId);
  const order = await getOrder(client, tnOrderId);
  await projectOrder(storeId, order);
}

/**
 * Imports historical orders for a store to populate metrics before any webhooks arrive.
 */
export async function backfillOrders(
  storeId: string,
  opts: { from?: string; to?: string; perPage?: number; maxPages?: number } = {},
): Promise<BackfillResult> {
  const { client } = await getStoreClient(storeId);
  return runBackfill(storeId, client, opts);
}
