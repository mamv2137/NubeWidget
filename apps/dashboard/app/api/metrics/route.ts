import type { NextRequest } from "next/server";
import { MetricsQuery } from "@nube/contracts";
import { badRequest, handle, requireStore, zodToDetails } from "@/lib/api";
import { getMetrics } from "@/lib/metrics-service";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handle("api.metrics", async () => {
    const storeId = await requireStore();
    const { searchParams } = new URL(req.url);
    const parsed = MetricsQuery.safeParse({
      block_instance_id: searchParams.get("block_instance_id") ?? undefined,
      from: searchParams.get("from"),
      to: searchParams.get("to"),
    });
    if (!parsed.success) throw badRequest("Query inválida", zodToDetails(parsed.error));
    const points = await getMetrics(storeId, {
      blockInstanceId: parsed.data.block_instance_id,
      from: parsed.data.from,
      to: parsed.data.to,
    });
    return { points };
  });
}
