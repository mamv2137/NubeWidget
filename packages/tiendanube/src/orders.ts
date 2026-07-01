import type { TiendanubeClient } from "./client";

/**
 * Minimal typings for the Tiendanube Order resource — only the fields we project for
 * revenue + attribution. The API returns many more; we ignore the rest.
 * Requires the `read_orders` scope.
 */
export interface TnOrderProduct {
  product_id?: number | string;
  variant_id?: number | string;
  quantity?: number | string;
  price?: string | number;
  name?: string;
}

export interface TnOrder {
  id: number | string;
  number?: number | string;
  currency?: string;
  /** order grand total, decimal string e.g. "1999.90". */
  total?: string | number;
  /** paid | pending | authorized | refunded | voided | abandoned */
  payment_status?: string;
  /** open | closed | cancelled */
  status?: string;
  /** ISO timestamp the order was placed. */
  created_at?: string;
  products?: TnOrderProduct[];
}

const ORDER_FIELDS = "id,number,currency,total,payment_status,status,created_at,products";

/** Fetches a single order with the fields needed for metrics/attribution. */
export async function getOrder(client: TiendanubeClient, orderId: string | number): Promise<TnOrder> {
  return client.get<TnOrder>(`/orders/${orderId}?fields=${ORDER_FIELDS}`);
}

export interface ListOrdersParams {
  /** ISO timestamp; only orders created at/after this are returned. */
  createdAtMin?: string;
  /** ISO timestamp; only orders created at/before this are returned. */
  createdAtMax?: string;
  /** 1-based page number. */
  page?: number;
  /** page size (Tiendanube caps at 200). */
  perPage?: number;
}

/** Lists orders (one page) with the fields needed for metrics/attribution. */
export async function listOrders(
  client: TiendanubeClient,
  params: ListOrdersParams = {},
): Promise<TnOrder[]> {
  const qs = new URLSearchParams({
    fields: ORDER_FIELDS,
    per_page: String(params.perPage ?? 200),
    page: String(params.page ?? 1),
  });
  if (params.createdAtMin) qs.set("created_at_min", params.createdAtMin);
  if (params.createdAtMax) qs.set("created_at_max", params.createdAtMax);
  return client.get<TnOrder[]>(`/orders?${qs.toString()}`);
}
