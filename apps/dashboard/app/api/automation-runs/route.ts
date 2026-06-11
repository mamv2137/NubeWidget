import { handle, requireStore } from "@/lib/api";
import { listRuns } from "@/lib/automations-service";

export const runtime = "nodejs";

export async function GET() {
  return handle("api.automation-runs", async () => {
    const storeId = await requireStore();
    return { runs: await listRuns(storeId) };
  });
}
