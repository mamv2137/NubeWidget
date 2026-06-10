import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { StorefrontEventBatch } from "@nube/contracts";
import { logger } from "@nube/observability";
import { ingestBatch } from "@/lib/ingest-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const log = logger.child({ component: "ingest.events" });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/**
 * Public storefront event ingestion. The runtime sends batches via sendBeacon as
 * text/plain (keeps the request CORS-simple), so we read the raw body and parse it.
 */
export async function POST(req: NextRequest) {
  let json: unknown;
  try {
    json = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400, headers: CORS });
  }

  const parsed = StorefrontEventBatch.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid batch" }, { status: 400, headers: CORS });
  }

  try {
    const result = await ingestBatch(parsed.data);
    log.info("ingested", { store_id: parsed.data.store_id, ...result });
    return NextResponse.json(result, { status: 200, headers: CORS });
  } catch (err) {
    log.error("ingest failed", { err });
    return NextResponse.json({ error: "internal" }, { status: 500, headers: CORS });
  }
}
