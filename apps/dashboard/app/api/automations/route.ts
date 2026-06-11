import type { NextRequest } from "next/server";
import { CreateAutomationInput } from "@nube/contracts";
import { badRequest, handle, requireStore, zodToDetails } from "@/lib/api";
import { createAutomation, listAutomations } from "@/lib/automations-service";

export const runtime = "nodejs";

export async function GET() {
  return handle("api.automations.list", async () => {
    const storeId = await requireStore();
    return { automations: await listAutomations(storeId) };
  });
}

export async function POST(req: NextRequest) {
  return handle("api.automations.create", async () => {
    const storeId = await requireStore();
    const parsed = CreateAutomationInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw badRequest("Payload inválido", zodToDetails(parsed.error));
    return createAutomation(storeId, parsed.data);
  });
}
