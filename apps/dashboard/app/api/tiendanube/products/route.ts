import type { NextRequest } from "next/server";
import { handle, requireStore } from "@/lib/api";
import { getStoreClient } from "@/lib/tiendanube-client";

export const runtime = "nodejs";

interface TnProduct {
  id: number | string;
  name?: Record<string, string> | string;
  images?: { src?: string }[];
  variants?: { price?: string | number }[];
}

function localized(name: TnProduct["name"]): string {
  if (!name) return "";
  if (typeof name === "string") return name;
  return name.es ?? name.pt ?? name.en ?? Object.values(name)[0] ?? "";
}

/** Search the store's Tiendanube products for the picker (cross-sell etc.). */
export async function GET(req: NextRequest) {
  return handle("api.tiendanube.products", async () => {
    const storeId = await requireStore();
    const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
    const { client } = await getStoreClient(storeId);

    const query = new URLSearchParams({ per_page: "20", fields: "id,name,images,variants" });
    if (q) query.set("q", q);
    const products = await client.get<TnProduct[]>(`/products?${query.toString()}`);

    return {
      products: products.map((p) => ({
        id: String(p.id),
        title: localized(p.name),
        image: p.images?.[0]?.src,
        price: p.variants?.[0]?.price != null ? String(p.variants[0].price) : undefined,
      })),
    };
  });
}
