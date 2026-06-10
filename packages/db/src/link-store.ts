import "./load-env";
import { eq } from "drizzle-orm";
import { encryptToken } from "@nube/tiendanube";
import { db } from "./client";
import { stores } from "./schema";

/**
 * Provisions/links a Tiendanube store directly from an access token (bypassing the OAuth
 * round-trip) — handy to wire a demo store before the public OAuth callback is reachable.
 * The token is encrypted at rest exactly like the OAuth flow does.
 *
 * Run:
 *   LINK_ACCESS_TOKEN=... LINK_USER_ID=... LINK_SCOPE=write_products \
 *   pnpm --filter @nube/db link-store
 */
async function main() {
  const token = process.env.LINK_ACCESS_TOKEN;
  const userId = process.env.LINK_USER_ID;
  const scope = process.env.LINK_SCOPE ?? "";
  const key = process.env.TOKEN_ENCRYPTION_KEY;
  const name = process.env.LINK_STORE_NAME ?? "Demo Store";

  if (!token || !userId) throw new Error("LINK_ACCESS_TOKEN and LINK_USER_ID are required");
  if (!key) throw new Error("TOKEN_ENCRYPTION_KEY is required");

  const accessTokenEnc = encryptToken(token, key);
  const scopes = scope.split(",").map((s) => s.trim()).filter(Boolean);

  const rows = await db
    .insert(stores)
    .values({ tnStoreId: userId, name, accessTokenEnc, scopes, status: "active", planKey: "free" })
    .onConflictDoUpdate({
      target: stores.tnStoreId,
      set: { accessTokenEnc, scopes, status: "active", uninstalledAt: null },
    })
    .returning({ id: stores.id, tnStoreId: stores.tnStoreId });

  const row = rows[0]!;
  // eslint-disable-next-line no-console
  console.log(`Linked store tn_store_id=${row.tnStoreId} -> internal id=${row.id}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  });
