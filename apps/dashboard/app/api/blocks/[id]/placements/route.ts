import type { NextRequest } from "next/server";
import { UpsertPlacementInput } from "@nube/contracts";
import { badRequest, handle, requireStore, zodToDetails } from "@/lib/api";
import { createPlacement, listPlacements } from "@/lib/blocks-service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  return handle("api.placements.list", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    return { placements: await listPlacements(storeId, id) };
  });
}

export async function POST(req: NextRequest, { params }: Params) {
  return handle("api.placements.create", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    const parsed = UpsertPlacementInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw badRequest("Payload inválido", zodToDetails(parsed.error));
    return createPlacement(storeId, id, parsed.data);
  });
}
