import { handle, requireStore } from "@/lib/api";
import { listRecipes } from "@/lib/automations-service";

export const runtime = "nodejs";

export async function GET() {
  return handle("api.recipes", async () => {
    const storeId = await requireStore();
    return { recipes: await listRecipes(storeId) };
  });
}
