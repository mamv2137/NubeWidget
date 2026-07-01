import { and, desc, eq, schema, withStore } from "@nube/db";
import type { ActionSpec, CreateAutomationInput } from "@nube/contracts";
import { badRequest, notFound } from "./api";

/** Recipe catalog (global, non-tenant). */
export async function listRecipes(storeId: string) {
  return withStore(storeId, (tx) =>
    tx
      .select({
        key: schema.recipes.key,
        name: schema.recipes.name,
        description: schema.recipes.description,
        trigger: schema.recipes.trigger,
        conditions: schema.recipes.conditions,
        defaultActions: schema.recipes.defaultActions,
      })
      .from(schema.recipes),
  );
}

export async function listAutomations(storeId: string) {
  return withStore(storeId, (tx) =>
    tx
      .select({
        id: schema.automations.id,
        recipeKey: schema.automations.recipeKey,
        recipeName: schema.recipes.name,
        blockInstanceId: schema.automations.blockInstanceId,
        actions: schema.automations.actions,
        config: schema.automations.config,
        status: schema.automations.status,
        createdAt: schema.automations.createdAt,
      })
      .from(schema.automations)
      .innerJoin(schema.recipes, eq(schema.recipes.key, schema.automations.recipeKey))
      .where(eq(schema.automations.storeId, storeId))
      .orderBy(desc(schema.automations.createdAt)),
  );
}

export async function createAutomation(storeId: string, input: CreateAutomationInput) {
  return withStore(storeId, async (tx) => {
    const recipeRows = await tx
      .select({ defaultActions: schema.recipes.defaultActions })
      .from(schema.recipes)
      .where(eq(schema.recipes.key, input.recipe_key))
      .limit(1);
    const recipe = recipeRows[0];
    if (!recipe) throw badRequest(`Recipe desconocida: ${input.recipe_key}`);

    const actions = (input.actionsOverride ?? recipe.defaultActions) as ActionSpec[];

    const rows = await tx
      .insert(schema.automations)
      .values({
        storeId,
        recipeKey: input.recipe_key,
        blockInstanceId: input.block_instance_id ?? null,
        actions,
        config: input.config ?? {},
        status: "active",
      })
      .returning();
    return rows[0]!;
  });
}

export async function updateAutomation(storeId: string, id: string, status: "active" | "paused") {
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .update(schema.automations)
      .set({ status })
      .where(and(eq(schema.automations.id, id), eq(schema.automations.storeId, storeId)))
      .returning();
    if (rows.length === 0) throw notFound("Automatización no encontrada");
    return rows[0]!;
  });
}

export async function deleteAutomation(storeId: string, id: string) {
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .delete(schema.automations)
      .where(and(eq(schema.automations.id, id), eq(schema.automations.storeId, storeId)))
      .returning({ id: schema.automations.id });
    if (rows.length === 0) throw notFound("Automatización no encontrada");
    return { deleted: true };
  });
}

/** Recent runs with their per-action executions. */
export async function listRuns(storeId: string, limit = 50) {
  return withStore(storeId, async (tx) => {
    const runs = await tx
      .select({
        id: schema.automationRuns.id,
        automationId: schema.automationRuns.automationId,
        recipeName: schema.recipes.name,
        status: schema.automationRuns.status,
        context: schema.automationRuns.context,
        startedAt: schema.automationRuns.startedAt,
        finishedAt: schema.automationRuns.finishedAt,
        error: schema.automationRuns.error,
      })
      .from(schema.automationRuns)
      .innerJoin(schema.automations, eq(schema.automations.id, schema.automationRuns.automationId))
      .innerJoin(schema.recipes, eq(schema.recipes.key, schema.automations.recipeKey))
      .where(eq(schema.automationRuns.storeId, storeId))
      .orderBy(desc(schema.automationRuns.startedAt))
      .limit(limit);

    if (runs.length === 0) return [];

    const runIds = runs.map((r) => r.id);
    const actions = await tx
      .select({
        runId: schema.actionExecutions.runId,
        actionType: schema.actionExecutions.actionType,
        status: schema.actionExecutions.status,
        executedAt: schema.actionExecutions.executedAt,
      })
      .from(schema.actionExecutions)
      .where(eq(schema.actionExecutions.storeId, storeId));

    const byRun = new Map<string, typeof actions>();
    for (const a of actions) {
      if (!runIds.includes(a.runId)) continue;
      const list = byRun.get(a.runId) ?? [];
      list.push(a);
      byRun.set(a.runId, list);
    }
    return runs.map((r) => ({ ...r, actions: byRun.get(r.id) ?? [] }));
  });
}
