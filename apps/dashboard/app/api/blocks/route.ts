import type { NextRequest } from "next/server";
import { CreateBlockInstanceInput } from "@nube/contracts";
import { badRequest, handle, requireStore, zodToDetails } from "@/lib/api";
import { createInstance, listInstances } from "@/lib/blocks-service";

export const runtime = "nodejs";

export async function GET() {
  return handle("api.blocks.list", async () => {
    const storeId = await requireStore();
    return { blocks: await listInstances(storeId) };
  });
}

export async function POST(req: NextRequest) {
  return handle("api.blocks.create", async () => {
    const storeId = await requireStore();
    const parsed = CreateBlockInstanceInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw badRequest("Payload inválido", zodToDetails(parsed.error));
    return createInstance(storeId, parsed.data);
  });
}
