import type { ActionSpec, StorefrontEvent } from "@nube/contracts";
import type { Transaction } from "@nube/db";
import type { Logger } from "@nube/observability";

/** Context handed to every action handler when an automation run executes it. */
export interface ActionContext {
  storeId: string;
  runId: string;
  /** the event that triggered the run (source for templated values). */
  event: StorefrontEvent;
  /** automation-level config overrides. */
  config: Record<string, unknown>;
  /** open transaction (for DB-affecting actions like toggle_block). */
  tx: Transaction;
  log: Logger;
}

export interface ActionResult {
  status: "success" | "failed" | "skipped";
  request?: Record<string, unknown>;
  response?: Record<string, unknown>;
  error?: string;
}

export interface ActionHandler<T extends ActionSpec = ActionSpec> {
  type: T["type"];
  execute(action: T, ctx: ActionContext): Promise<ActionResult>;
}

/** Resolve {{dot.path}} tokens in strings against a context object. */
export function resolveTemplate<T>(value: T, scope: Record<string, unknown>): T {
  if (typeof value === "string") {
    return value.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path: string) => {
      const resolved = path.split(".").reduce<unknown>((acc, k) => (acc == null ? acc : (acc as Record<string, unknown>)[k]), scope);
      return resolved == null ? "" : String(resolved);
    }) as unknown as T;
  }
  if (Array.isArray(value)) return value.map((v) => resolveTemplate(v, scope)) as unknown as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, resolveTemplate(v, scope)]),
    ) as T;
  }
  return value;
}
