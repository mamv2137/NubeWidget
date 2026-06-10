import { listCatalog } from "@nube/blocks";
import { handle, requireStore } from "@/lib/api";

export const runtime = "nodejs";

/** The serializable block catalog (definitions + presets + editor field descriptors). */
export async function GET() {
  return handle("api.catalog", async () => {
    await requireStore();
    return { blocks: listCatalog() };
  });
}
