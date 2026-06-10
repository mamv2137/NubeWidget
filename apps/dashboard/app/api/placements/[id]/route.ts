import type { NextRequest } from "next/server";
import { handle, requireStore } from "@/lib/api";
import { deletePlacement } from "@/lib/blocks-service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle("api.placements.delete", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    return deletePlacement(storeId, id);
  });
}
