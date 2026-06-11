import type { NextRequest } from "next/server";
import { z } from "zod";
import { badRequest, handle, requireStore, zodToDetails } from "@/lib/api";
import { deleteAutomation, updateAutomation } from "@/lib/automations-service";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const PatchInput = z.object({ status: z.enum(["active", "paused"]) });

export async function PATCH(req: NextRequest, { params }: Params) {
  return handle("api.automations.update", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    const parsed = PatchInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw badRequest("Payload inválido", zodToDetails(parsed.error));
    return updateAutomation(storeId, id, parsed.data.status);
  });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle("api.automations.delete", async () => {
    const storeId = await requireStore();
    const { id } = await params;
    return deleteAutomation(storeId, id);
  });
}
