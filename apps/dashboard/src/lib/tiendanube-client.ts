import { eq, schema, withStore } from "@nube/db";
import { decryptToken, TiendanubeClient } from "@nube/tiendanube";
import { env } from "./env";
import { ApiException } from "./api";

/** Builds an authenticated Tiendanube API client for the current store (decrypts its token). */
export async function getStoreClient(storeId: string): Promise<{ client: TiendanubeClient; tnStoreId: string }> {
  const store = await withStore(storeId, async (tx) => {
    const rows = await tx
      .select({ tnStoreId: schema.stores.tnStoreId, tokenEnc: schema.stores.accessTokenEnc })
      .from(schema.stores)
      .where(eq(schema.stores.id, storeId))
      .limit(1);
    return rows[0] ?? null;
  });
  if (!store || !store.tokenEnc) {
    throw new ApiException(409, "store_not_connected", "La tienda no tiene un token de Tiendanube válido");
  }
  const accessToken = decryptToken(store.tokenEnc, env.tokenEncryptionKey());
  return { client: new TiendanubeClient({ storeId: store.tnStoreId, accessToken }), tnStoreId: store.tnStoreId };
}
