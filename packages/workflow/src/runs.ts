import { eq, schema, sql } from "@nube/db";
import type { Transaction } from "@nube/db";
import type { StorefrontEvent } from "@nube/contracts";
import type { ActionResult } from "./actions/types";

/** Opens an automation run and meters it against the store's monthly run counter. */
export async function openRun(
  tx: Transaction,
  storeId: string,
  automationId: string,
  event: StorefrontEvent,
): Promise<string> {
  const rows = await tx
    .insert(schema.automationRuns)
    .values({
      storeId,
      automationId,
      status: "running",
      triggerEventId: event.event_id,
      context: {
        visitor_id: event.visitor_id,
        session_id: event.session_id,
        event_type: event.type,
        product_id: event.product_id,
      },
    })
    .returning({ id: schema.automationRuns.id });

  const period = event.ts.slice(0, 7);
  await tx
    .insert(schema.usageCounters)
    .values({ storeId, period, metric: "automation_runs", count: 1 })
    .onConflictDoUpdate({
      target: [schema.usageCounters.storeId, schema.usageCounters.period, schema.usageCounters.metric],
      set: { count: sql`${schema.usageCounters.count} + 1` },
    });

  return rows[0]!.id;
}

export async function recordAction(
  tx: Transaction,
  runId: string,
  storeId: string,
  actionType: string,
  result: ActionResult,
): Promise<void> {
  await tx.insert(schema.actionExecutions).values({
    runId,
    storeId,
    actionType,
    status: result.status,
    request: result.request ?? null,
    response: result.response ?? null,
  });
}

export async function completeRun(
  tx: Transaction,
  runId: string,
  status: "completed" | "failed",
  error?: string,
): Promise<void> {
  await tx
    .update(schema.automationRuns)
    .set({ status, finishedAt: new Date(), error: error ?? null })
    .where(eq(schema.automationRuns.id, runId));
}
