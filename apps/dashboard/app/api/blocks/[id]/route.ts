import type { NextRequest } from "next/server";
import { UpdateBlockInstanceInput } from "@nube/contracts";
import { badRequest, handle, notFound, requireStore, zodToDetails } from "@/lib/api";
import { deleteInstance, getInstance, updateInstance } from "@/lib/blocks-service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  return handle("api.blocks.get", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    const instance = await getInstance(storeId, id);
    if (!instance) throw notFound("Bloque no encontrado");
    return instance;
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  return handle("api.blocks.update", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    const parsed = UpdateBlockInstanceInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw badRequest("Payload inválido", zodToDetails(parsed.error));
    return updateInstance(storeId, id, parsed.data);
  });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle("api.blocks.delete", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    return deleteInstance(storeId, id);
  });
}
