import type { NextRequest } from "next/server";
import { UpdatePlacementInput } from "@nube/contracts";
import { badRequest, handle, requireStore, zodToDetails } from "@/lib/api";
import { deletePlacement, updatePlacement } from "@/lib/blocks-service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handle("api.placements.update", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    const parsed = UpdatePlacementInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw badRequest("Payload inválido", zodToDetails(parsed.error));
    return updatePlacement(storeId, id, parsed.data);
  });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle("api.placements.delete", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    return deletePlacement(storeId, id);
  });
}
