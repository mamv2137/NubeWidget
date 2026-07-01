import { eq, schema, withStore } from "@nube/db";

export interface StoreInfo {
  id: string;
  tnStoreId: string;
  name: string;
  domain: string | null;
  currency: string;
  planKey: string;
  status: string;
}

/** Loads display metadata for the store currently in session (header/identity in the UI). */
export async function getStoreInfo(storeId: string): Promise<StoreInfo | null> {
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .select({
        id: schema.stores.id,
        tnStoreId: schema.stores.tnStoreId,
        name: schema.stores.name,
        domain: schema.stores.domain,
        currency: schema.stores.currency,
        planKey: schema.stores.planKey,
        status: schema.stores.status,
      })
      .from(schema.stores)
      .where(eq(schema.stores.id, storeId))
      .limit(1);
    return rows[0] ?? null;
  });
}
