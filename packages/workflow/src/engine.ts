import { and, eq, gte, schema, sql, withStore } from "@nube/db";
import type { Transaction } from "@nube/db";
import type { ActionSpec, RecipeCondition, RecipeTrigger, StorefrontEvent } from "@nube/contracts";
import { logger } from "@nube/observability";
import { dispatchAction } from "./actions/registry";
import { completeRun, openRun, recordAction } from "./runs";

const log = logger.child({ component: "workflow.engine" });

interface AutomationRow {
  id: string;
  recipeKey: string;
  blockInstanceId: string | null;
  actions: ActionSpec[];
  config: Record<string, unknown>;
  trigger: RecipeTrigger;
  conditions: RecipeCondition[];
}

/**
 * Evaluates one ingested event against the store's active automations and fires the ones
 * that match. Handles `immediate` and `aggregate` triggers inline; `absence` (delayed) is
 * skipped here and left to a scheduled adapter (see design D5 MVP note).
 */
export async function evaluateEventForAutomations(event: StorefrontEvent): Promise<void> {
  await withStore(event.store_id, async (tx) => {
    const automations = await loadMatching(tx, event);
    for (const a of automations) {
      try {
        if (await shouldFire(tx, a, event)) {
          await runAutomation(tx, a, event);
        }
      } catch (err) {
        log.error("automation evaluation failed", { err, automation_id: a.id, store_id: event.store_id });
      }
    }
  });
}

async function loadMatching(tx: Transaction, event: StorefrontEvent): Promise<AutomationRow[]> {
  const rows = await tx
    .select({
      id: schema.automations.id,
      recipeKey: schema.automations.recipeKey,
      blockInstanceId: schema.automations.blockInstanceId,
      actions: schema.automations.actions,
      config: schema.automations.config,
      trigger: schema.recipes.trigger,
      conditions: schema.recipes.conditions,
    })
    .from(schema.automations)
    .innerJoin(schema.recipes, eq(schema.recipes.key, schema.automations.recipeKey))
    .where(and(eq(schema.automations.storeId, event.store_id), eq(schema.automations.status, "active")));

  return rows.filter(
    (r) =>
      r.trigger.event === event.type &&
      (r.blockInstanceId == null || r.blockInstanceId === event.block_instance_id),
  ) as AutomationRow[];
}

function matchConditions(conditions: RecipeCondition[], event: StorefrontEvent): boolean {
  return conditions.every((c) => {
    const v = event.props?.[c.path];
    if (c.op === "exists") return v !== undefined && v !== null;
    if (c.op === "eq") return v === c.value;
    if (c.op === "neq") return v !== c.value;
    return false;
  });
}

async function shouldFire(tx: Transaction, a: AutomationRow, event: StorefrontEvent): Promise<boolean> {
  if (!matchConditions(a.conditions, event)) return false;

  const trigger = a.trigger;
  if (trigger.kind === "immediate") return true;

  if (trigger.kind === "absence") {
    // Needs durable scheduling (wait `within`, then re-check). Deferred to the scheduler adapter.
    log.info("absence recipe deferred (needs scheduler)", { automation_id: a.id });
    return false;
  }

  // aggregate: fire once when the event count reaches the threshold within the window,
  // with no `unless` conversion, and no prior run already opened for this visitor.
  const windowStart = new Date(Date.parse(event.ts) - trigger.within * 1000);

  const counted = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.eventsRaw)
    .where(
      and(
        eq(schema.eventsRaw.storeId, event.store_id),
        eq(schema.eventsRaw.visitorId, event.visitor_id),
        eq(schema.eventsRaw.type, trigger.event),
        gte(schema.eventsRaw.occurredAt, windowStart),
      ),
    );
  if ((counted[0]?.n ?? 0) < trigger.count) return false;

  if (trigger.unless) {
    const conversions = await tx
      .select({ id: schema.eventsRaw.eventId })
      .from(schema.eventsRaw)
      .where(
        and(
          eq(schema.eventsRaw.storeId, event.store_id),
          eq(schema.eventsRaw.visitorId, event.visitor_id),
          eq(schema.eventsRaw.type, trigger.unless),
          gte(schema.eventsRaw.occurredAt, windowStart),
        ),
      )
      .limit(1);
    if (conversions.length > 0) return false;
  }

  const priorRun = await tx
    .select({ id: schema.automationRuns.id })
    .from(schema.automationRuns)
    .where(
      and(
        eq(schema.automationRuns.automationId, a.id),
        gte(schema.automationRuns.startedAt, windowStart),
        sql`${schema.automationRuns.context}->>'visitor_id' = ${event.visitor_id}`,
      ),
    )
    .limit(1);
  if (priorRun.length > 0) return false;

  return true;
}

async function runAutomation(tx: Transaction, a: AutomationRow, event: StorefrontEvent): Promise<void> {
  const runId = await openRun(tx, event.store_id, a.id, event);
  let failed = false;

  for (const action of a.actions) {
    const result = await dispatchAction(action, {
      storeId: event.store_id,
      runId,
      event,
      config: a.config,
      tx,
      log,
    });
    await recordAction(tx, runId, event.store_id, action.type, result);
    if (result.status === "failed") failed = true;
  }

  await completeRun(tx, runId, failed ? "failed" : "completed");
  log.info("automation run finished", { automation_id: a.id, run_id: runId, status: failed ? "failed" : "completed" });
}
