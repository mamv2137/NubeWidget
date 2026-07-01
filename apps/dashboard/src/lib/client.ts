import type {
  ActionSpec,
  CreateBlockInstanceInput,
  MetricsPoint,
  RecipeCondition,
  RecipeTrigger,
  TargetingRule,
  ThemeTokens,
  UpdateBlockInstanceInput,
  UpdatePlacementInput,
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
  previewContext: () =>
    fetchJson<{
      blocks: {
        id: string;
        name: string;
        definitionKey: string;
        structuralVariant: string;
        theme: ThemeTokens;
        config: Record<string, unknown>;
        placementId: string;
        priority: number;
        anchor?: string | null;
      }[];
    }>("/api/blocks/preview-context"),
  createBlock: (input: CreateBlockInstanceInput) =>
    fetchJson<{ id: string }>("/api/blocks", { method: "POST", body: JSON.stringify(input) }),
  updateBlock: (id: string, input: UpdateBlockInstanceInput) =>
    fetchJson<{ id: string }>(`/api/blocks/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteBlock: (id: string) => fetchJson<{ deleted: true }>(`/api/blocks/${id}`, { method: "DELETE" }),
  listPlacements: (id: string) => fetchJson<{ placements: PlacementDTO[] }>(`/api/blocks/${id}/placements`),
  createPlacement: (id: string, input: UpsertPlacementInput) =>
    fetchJson<PlacementDTO>(`/api/blocks/${id}/placements`, { method: "POST", body: JSON.stringify(input) }),
  updatePlacement: (placementId: string, input: UpdatePlacementInput) =>
    fetchJson<PlacementDTO>(`/api/placements/${placementId}`, { method: "PATCH", body: JSON.stringify(input) }),
  deletePlacement: (placementId: string) =>
    fetchJson<{ deleted: true }>(`/api/placements/${placementId}`, { method: "DELETE" }),
  metrics: (params: { block_instance_id?: string; from: string; to: string }) => {
    const qs = new URLSearchParams({ from: params.from, to: params.to });
    if (params.block_instance_id) qs.set("block_instance_id", params.block_instance_id);
    return fetchJson<{ points: MetricsPoint[] }>(`/api/metrics?${qs.toString()}`);
  },
  blocks: () => fetchJson<{ blocks: BlockSummary[] }>("/api/blocks"),
  recipes: () => fetchJson<{ recipes: RecipeDTO[] }>("/api/recipes"),
  automations: () => fetchJson<{ automations: AutomationDTO[] }>("/api/automations"),
  createAutomation: (input: {
    recipe_key: string;
    block_instance_id?: string;
    actionsOverride?: ActionSpec[];
    config?: Record<string, unknown>;
  }) => fetchJson<{ id: string }>("/api/automations", { method: "POST", body: JSON.stringify(input) }),
  setAutomationStatus: (id: string, status: "active" | "paused") =>
    fetchJson<{ id: string }>(`/api/automations/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  deleteAutomation: (id: string) =>
    fetchJson<{ deleted: true }>(`/api/automations/${id}`, { method: "DELETE" }),
  runs: () => fetchJson<{ runs: RunDTO[] }>("/api/automation-runs"),
  searchProducts: (q: string) =>
    fetchJson<{ products: ProductOption[] }>(`/api/tiendanube/products?q=${encodeURIComponent(q)}`),
};

export interface ProductOption {
  id: string;
  title: string;
  image?: string;
  price?: string;
  /** real attribute variants (Talle/Color…), e.g. { label: "S / Rojo" }; absent if the product has none. */
  variants?: { id: string; label: string; price?: string }[];
}

/** Minimal widget identity used by the automation scope selector. */
export interface BlockSummary {
  id: string;
  name: string;
  definitionKey: string;
  status: "active" | "inactive" | string;
  hasPlacement?: boolean;
}

export interface RecipeDTO {
  key: string;
  name: string;
  description: string | null;
  trigger: RecipeTrigger;
  conditions: RecipeCondition[];
  defaultActions: ActionSpec[];
}
export interface AutomationDTO {
  id: string;
  recipeKey: string;
  recipeName: string;
  blockInstanceId: string | null;
  status: "active" | "paused";
  actions: ActionSpec[];
  config?: Record<string, unknown>;
  createdAt: string;
}

export interface RunActionDTO {
  actionType: string;
  status: string;
  executedAt?: string;
}
export interface RunContextDTO {
  visitor_id?: string;
  session_id?: string;
  event_type?: string;
  product_id?: string;
}
export interface RunDTO {
  id: string;
  recipeName: string;
  status: "running" | "completed" | "failed";
  startedAt: string;
  finishedAt: string | null;
  context: RunContextDTO | null;
  error: string | null;
  actions: RunActionDTO[];
}

export interface PlacementDTO {
  id: string;
  location: "pdp" | "cart" | "global";
  rules: { match: "all" | "any"; conditions: { type: string; op: string; values: string[] }[] };
  anchor: string | null;
  renderMode: "inline" | "sticky" | "floating" | "overlay";
  priority: number;
  enabled: boolean;
  targeting?: TargetingRule | null;
}
