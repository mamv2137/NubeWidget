import { and, eq, or, schema, withStore, withSystem } from "@nube/db";
import type {
  PlacementLocation,
  PlacementRules,
  RenderableBlock,
  RenderMode,
  RuntimeConfigResponse,
  ThemeTokens,
} from "@nube/contracts";

/**
 * Resolves what the storefront should render for a Tiendanube store + page context.
 * Steps: TN store id → internal store (system lookup) → active instances whose enabled
 * placements for this location match the targeting rules. Returns null if the store is
 * unknown/uninstalled.
 */

interface MatchContext {
  productId?: string;
  categories: string[];
  tags: string[];
}

function matchRules(rules: PlacementRules, ctx: MatchContext): boolean {
  if (rules.conditions.length === 0) return true;
  const results = rules.conditions.map((cond) => {
    const haystack =
      cond.type === "product" ? (ctx.productId ? [ctx.productId] : []) : cond.type === "category" ? ctx.categories : ctx.tags;
    const intersects = cond.values.some((v) => haystack.includes(v));
    return cond.op === "not_in" ? !intersects : intersects;
  });
  return rules.match === "any" ? results.some(Boolean) : results.every(Boolean);
}

export async function resolveRuntimeConfig(
  tnStoreId: string,
  location: PlacementLocation,
  ctx: MatchContext,
  ingestUrl: string,
): Promise<RuntimeConfigResponse | null> {
  const store = await withSystem(async (tx) => {
    const rows = await tx
      .select({ id: schema.stores.id, status: schema.stores.status, themeTokens: schema.stores.themeTokens })
      .from(schema.stores)
      .where(eq(schema.stores.tnStoreId, tnStoreId))
      .limit(1);
    return rows[0] ?? null;
  });
  if (!store || store.status !== "active") return null;

  const blocks = await withStore(store.id, async (tx) => {
    const instances = await tx
      .select()
      .from(schema.blockInstances)
      .where(and(eq(schema.blockInstances.storeId, store.id), eq(schema.blockInstances.status, "active")));

    // `global` placements apply on every page, so include them alongside the requested location.
    const placements = await tx
      .select()
      .from(schema.placements)
      .where(
        and(
          eq(schema.placements.storeId, store.id),
          or(eq(schema.placements.location, location), eq(schema.placements.location, "global")),
          eq(schema.placements.enabled, true),
        ),
      );

    const placementsByInstance = new Map<string, typeof placements>();
    for (const p of placements) {
      const list = placementsByInstance.get(p.blockInstanceId) ?? [];
      list.push(p);
      placementsByInstance.set(p.blockInstanceId, list);
    }

    const renderable: RenderableBlock[] = [];
    for (const inst of instances) {
      const matches = (placementsByInstance.get(inst.id) ?? []).filter((p) => matchRules(p.rules, ctx));
      if (matches.length === 0) continue;
      const best = matches.reduce((a, b) => (b.priority > a.priority ? b : a));
      renderable.push({
        instance_id: inst.id,
        definition_key: inst.definitionKey,
        structural_variant: inst.structuralVariant,
        theme: inst.theme as ThemeTokens,
        config: inst.config as Record<string, unknown>,
        priority: best.priority,
        render_mode: (best.renderMode ?? "inline") as RenderMode,
        ...(inst.elementStyles ? { element_styles: inst.elementStyles } : {}),
        ...(best.anchor ? { anchor: best.anchor } : {}),
        ...(best.targeting ? { targeting: best.targeting } : {}),
      });
    }
    return renderable;
  });

  return {
    storeId: store.id,
    location,
    ingestUrl,
    storeTheme: store.themeTokens ?? null,
    blocks,
  };
}
