import { handle, requireStore } from "@/lib/api";
import { listPdpPreviewBlocks } from "@/lib/blocks-service";

export const runtime = "nodejs";

export async function GET() {
  return handle("api.blocks.previewContext", async () => {
    const storeId = await requireStore();
    return { blocks: await listPdpPreviewBlocks(storeId) };
  });
}
