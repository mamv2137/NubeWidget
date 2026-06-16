import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { PlacementLocation } from "@nube/contracts";
import { logger } from "@nube/observability";
import { resolveRuntimeConfig } from "@/lib/runtime-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const log = logger.child({ component: "runtime.config" });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

function csv(value: string | null): string[] {
  return value ? value.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/**
 * Public storefront config endpoint. Returns the blocks to render for a store + page
 * context. Cached briefly at the edge; never leaks tenant data beyond the requested store.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const store = searchParams.get("store");
  const location = searchParams.get("location") as PlacementLocation | null;

  const { PlacementLocation } = await import("@nube/contracts");
  const parsedLocation = PlacementLocation.safeParse(location);
  if (!store || !parsedLocation.success) {
    return NextResponse.json({ error: "missing store or location" }, { status: 400, headers: CORS });
  }

  try {
    // Derive the ingest URL from this request's own origin so it works on any deployment
    // (localhost, ngrok, Vercel prod/preview) without extra configuration.
    const origin = new URL(req.url).origin;
    const config = await resolveRuntimeConfig(
      store,
      parsedLocation.data,
      {
        productId: searchParams.get("product_id") ?? undefined,
        categories: csv(searchParams.get("categories")),
        tags: csv(searchParams.get("tags")),
      },
      `${origin}/ingest/v1/events`,
    );

    if (!config) {
      return NextResponse.json({ storeId: "", location, ingestUrl: "", blocks: [] }, { status: 200, headers: CORS });
    }

    return NextResponse.json(config, {
      status: 200,
      headers: { ...CORS, "Cache-Control": "public, max-age=30, s-maxage=60" },
    });
  } catch (err) {
    log.error("config resolution failed", { err, store });
    return NextResponse.json({ error: "internal" }, { status: 500, headers: CORS });
  }
}
