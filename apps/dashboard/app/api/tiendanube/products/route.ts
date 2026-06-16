import type { NextRequest } from "next/server";
import { handle, requireStore } from "@/lib/api";
import { getStoreClient } from "@/lib/tiendanube-client";

export const runtime = "nodejs";

interface TnVariant {
  id?: number | string;
  price?: string | number;
  stock?: number | null;
  /** one localized object (or string) per product attribute, e.g. {es:"S"}, {es:"Rojo"} */
  values?: (Record<string, string> | string)[];
}
interface TnProduct {
  id: number | string;
  name?: Record<string, string> | string;
  images?: { src?: string }[];
  variants?: TnVariant[];
}

type Localizable = Record<string, string> | string | undefined;
function localized(name: Localizable): string {
  if (!name) return "";
  if (typeof name === "string") return name;
  return name.es ?? name.pt ?? name.en ?? Object.values(name)[0] ?? "";
}

/** Build a human label from a variant's attribute values, e.g. "S / Rojo". Empty for the
 *  implicit single-variant of products that have no real attributes. */
function variantLabel(v: TnVariant): string {
  return (v.values ?? []).map(localized).filter(Boolean).join(" / ");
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
      products: products.map((p) => {
        const variants = (p.variants ?? [])
          .map((v) => ({
            id: String(v.id ?? ""),
            label: variantLabel(v),
            price: v.price != null ? String(v.price) : undefined,
          }))
          .filter((v) => v.label); // keep only real attribute variants (skip the implicit single)
        return {
          id: String(p.id),
          title: localized(p.name),
          image: p.images?.[0]?.src,
          price: p.variants?.[0]?.price != null ? String(p.variants[0].price) : undefined,
          variants: variants.length ? variants : undefined,
        };
      }),
    };
  });
}
