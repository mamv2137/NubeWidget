import "./load-env";
import { eq, schema, withSystem } from "@nube/db";
import { decryptToken, TiendanubeClient } from "@nube/tiendanube";
import { runBackfill } from "../src/lib/orders-projection";

/**
 * One-off historical order import. Populates the local orders/order_items projection (and
 * widget attribution) from the Tiendanube orders API, so metrics show data before any
 * webhooks arrive.
 *
 * Run:
 *   BACKFILL_TN_STORE_ID=7833084 [BACKFILL_FROM=2026-01-01] [BACKFILL_TO=2026-06-27] \
 *   pnpm --filter @nube/dashboard backfill:orders
 */
async function main() {
  const tnStoreId = process.env.BACKFILL_TN_STORE_ID;
  const from = process.env.BACKFILL_FROM;
  const to = process.env.BACKFILL_TO;
  const key = process.env.TOKEN_ENCRYPTION_KEY;

  if (!tnStoreId) throw new Error("BACKFILL_TN_STORE_ID is required (Tiendanube store id)");
  if (!key) throw new Error("TOKEN_ENCRYPTION_KEY is required");

  const store = await withSystem(async (tx) => {
    const rows = await tx
      .select({
        id: schema.stores.id,
        tnStoreId: schema.stores.tnStoreId,
        tokenEnc: schema.stores.accessTokenEnc,
        scopes: schema.stores.scopes,
      })
      .from(schema.stores)
      .where(eq(schema.stores.tnStoreId, tnStoreId))
      .limit(1);
    return rows[0] ?? null;
  });

  if (!store) throw new Error(`No store found for tn_store_id=${tnStoreId}`);
  if (!store.tokenEnc) throw new Error("Store has no access token (uninstalled?)");
  if (!store.scopes.includes("read_orders")) {
    console.warn(
      `⚠️  store ${tnStoreId} scopes lack read_orders (${store.scopes.join(", ") || "none"}); the API may return 403`,
    );
  }

  const accessToken = decryptToken(store.tokenEnc, key);
  const client = new TiendanubeClient({ storeId: store.tnStoreId, accessToken });

  console.log(
    `🔄  Backfilling orders for store ${tnStoreId}${from ? ` from ${from}` : ""}${to ? ` to ${to}` : ""}…`,
  );
  const result = await runBackfill(store.id, client, { from, to });
  console.log(`✅  Done. Projected ${result.processed} order(s) across ${result.pages} page(s).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌  Backfill failed:", err);
    process.exit(1);
  });
