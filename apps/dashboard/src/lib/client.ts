import type {
  CreateBlockInstanceInput,
  MetricsPoint,
  UpdateBlockInstanceInput,
  UpsertPlacementInput,
} from "@nube/contracts";
import type { CatalogEntry } from "@nube/blocks";

/**
 * Client-side API helpers used by the (interactive) editor. Server components read data
 * directly through the service layer; only mutations/interactivity go through these.
 */

export class ClientApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.error?.message ?? `Request failed (${res.status})`;
    throw new ClientApiError(res.status, message, body?.error?.details);
  }
  return body as T;
}

export const api = {
  catalog: () => fetchJson<{ blocks: CatalogEntry[] }>("/api/catalog"),
  createBlock: (input: CreateBlockInstanceInput) =>
    fetchJson<{ id: string }>("/api/blocks", { method: "POST", body: JSON.stringify(input) }),
  updateBlock: (id: string, input: UpdateBlockInstanceInput) =>
    fetchJson<{ id: string }>(`/api/blocks/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteBlock: (id: string) => fetchJson<{ deleted: true }>(`/api/blocks/${id}`, { method: "DELETE" }),
  listPlacements: (id: string) => fetchJson<{ placements: PlacementDTO[] }>(`/api/blocks/${id}/placements`),
  createPlacement: (id: string, input: UpsertPlacementInput) =>
    fetchJson<PlacementDTO>(`/api/blocks/${id}/placements`, { method: "POST", body: JSON.stringify(input) }),
  deletePlacement: (placementId: string) =>
    fetchJson<{ deleted: true }>(`/api/placements/${placementId}`, { method: "DELETE" }),
  metrics: (params: { block_instance_id?: string; from: string; to: string }) => {
    const qs = new URLSearchParams({ from: params.from, to: params.to });
    if (params.block_instance_id) qs.set("block_instance_id", params.block_instance_id);
    return fetchJson<{ points: MetricsPoint[] }>(`/api/metrics?${qs.toString()}`);
  },
};

export interface PlacementDTO {
  id: string;
  location: "pdp" | "cart";
  rules: { match: "all" | "any"; conditions: { type: string; op: string; values: string[] }[] };
  priority: number;
  enabled: boolean;
}
