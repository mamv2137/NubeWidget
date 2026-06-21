import { and, eq, schema, withStore } from "@nube/db";
import type { Transaction } from "@nube/db";
import {
  getDefinition,
  isVariantAllowed,
  resolvePreset,
  validateBlockConfig,
} from "@nube/blocks";
import type {
  CreateBlockInstanceInput,
  UpdateBlockInstanceInput,
  UpdatePlacementInput,
  UpsertPlacementInput,
} from "@nube/contracts";
import { badRequest, notFound, unprocessable, zodToDetails } from "./api";

/**
 * Tenant-scoped block + placement operations. Every call runs inside withStore() so RLS
 * enforces isolation even if a filter is forgotten. Config is validated against the block
 * definition's schema on save/activation (registry-driven, not hardcoded per block).
 */

/**
 * Lists a store's block instances, each annotated with `hasPlacement` — whether it has at
 * least one placement configured. A widget with no placement never renders on the storefront,
 * so the dashboard flags it as incomplete.
 */
export function listInstances(storeId: string) {
  return withStore(storeId, async (tx) => {
    const instances = await tx
      .select()
      .from(schema.blockInstances)
      .where(eq(schema.blockInstances.storeId, storeId));

    const placementRows = await tx
      .select({ instanceId: schema.placements.blockInstanceId })
      .from(schema.placements)
      .where(eq(schema.placements.storeId, storeId));
    const withPlacement = new Set(placementRows.map((p) => p.instanceId));

    return instances.map((i) => ({ ...i, hasPlacement: withPlacement.has(i.id) }));
  });
}

export async function createInstance(storeId: string, input: CreateBlockInstanceInput) {
  const def = getDefinition(input.definition_key);
  if (!def) throw badRequest(`Definición desconocida: ${input.definition_key}`);
  const preset = resolvePreset(input.definition_key, input.preset);
  if (!preset) throw badRequest(`Preset desconocido: ${input.preset}`);

  return withStore(storeId, async (tx) => {
    const rows = await tx
      .insert(schema.blockInstances)
      .values({
        storeId,
        definitionKey: input.definition_key,
        name: input.name,
        status: "inactive",
        structuralVariant: preset.structuralVariant,
        theme: preset.theme,
        config: preset.config,
      })
      .returning();
    return rows[0]!;
  });
}

async function loadInstance(tx: Transaction, storeId: string, id: string) {
  const rows = await tx
    .select()
    .from(schema.blockInstances)
    .where(and(eq(schema.blockInstances.id, id), eq(schema.blockInstances.storeId, storeId)))
    .limit(1);
  return rows[0] ?? null;
}

export function getInstance(storeId: string, id: string) {
  return withStore(storeId, (tx) => loadInstance(tx, storeId, id));
}

export async function updateInstance(storeId: string, id: string, input: UpdateBlockInstanceInput) {
  return withStore(storeId, async (tx) => {
    const current = await loadInstance(tx, storeId, id);
    if (!current) throw notFound("Bloque no encontrado");

    if (input.structural_variant && !isVariantAllowed(current.definitionKey, input.structural_variant)) {
      throw unprocessable(`Variante no permitida: ${input.structural_variant}`);
    }

    const nextConfig = input.config ?? (current.config as Record<string, unknown>);
    const willActivate = input.status === "active";
    // Validate full config only when saving new config or activating (drafts may be partial).
    if (input.config !== undefined || willActivate) {
      const result = validateBlockConfig(current.definitionKey, nextConfig);
      if (!result.success) {
        throw unprocessable("Configuración inválida", zodToDetails(result.error));
      }
    }

    const rows = await tx
      .update(schema.blockInstances)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.structural_variant !== undefined ? { structuralVariant: input.structural_variant } : {}),
        ...(input.theme !== undefined ? { theme: input.theme } : {}),
        ...(input.config !== undefined ? { config: input.config } : {}),
        ...(input.element_styles !== undefined ? { elementStyles: input.element_styles } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.blockInstances.id, id), eq(schema.blockInstances.storeId, storeId)))
      .returning();
    return rows[0]!;
  });
}

export async function deleteInstance(storeId: string, id: string) {
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .delete(schema.blockInstances)
      .where(and(eq(schema.blockInstances.id, id), eq(schema.blockInstances.storeId, storeId)))
      .returning({ id: schema.blockInstances.id });
    if (rows.length === 0) throw notFound("Bloque no encontrado");
    return { deleted: true };
  });
}

/* ----------------------------------------------------------------- placements -- */

export function listPlacements(storeId: string, blockInstanceId: string) {
  return withStore(storeId, (tx) =>
    tx
      .select()
      .from(schema.placements)
      .where(
        and(
          eq(schema.placements.storeId, storeId),
          eq(schema.placements.blockInstanceId, blockInstanceId),
        ),
      ),
  );
}

export async function createPlacement(
  storeId: string,
  blockInstanceId: string,
  input: UpsertPlacementInput,
) {
  return withStore(storeId, async (tx) => {
    const instance = await loadInstance(tx, storeId, blockInstanceId);
    if (!instance) throw notFound("Bloque no encontrado");
    const def = getDefinition(instance.definitionKey);
    // `global` is a cross-cutting presentation location, not gated by a block's content placements.
    if (def && input.location !== "global" && !def.supportedPlacements.includes(input.location)) {
      throw unprocessable(`Este bloque no soporta la ubicación: ${input.location}`);
    }
    const rows = await tx
      .insert(schema.placements)
      .values({
        storeId,
        blockInstanceId,
        location: input.location,
        rules: input.rules,
        anchor: input.anchor ?? null,
        renderMode: input.render_mode,
        priority: input.priority,
        enabled: input.enabled,
        ...(input.targeting != null ? { targeting: input.targeting } : {}),
      })
      .returning();
    return rows[0]!;
  });
}

export async function updatePlacement(
  storeId: string,
  placementId: string,
  input: UpdatePlacementInput,
) {
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .update(schema.placements)
      .set({
        ...(input.anchor !== undefined ? { anchor: input.anchor ?? null } : {}),
        ...(input.render_mode !== undefined ? { renderMode: input.render_mode } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
        ...("targeting" in input ? { targeting: input.targeting ?? null } : {}),
      })
      .where(and(eq(schema.placements.id, placementId), eq(schema.placements.storeId, storeId)))
      .returning();
    if (rows.length === 0) throw notFound("Ubicación no encontrada");
    return rows[0]!;
  });
}

export async function deletePlacement(storeId: string, placementId: string) {
  return withStore(storeId, async (tx) => {
    const rows = await tx
      .delete(schema.placements)
      .where(and(eq(schema.placements.id, placementId), eq(schema.placements.storeId, storeId)))
      .returning({ id: schema.placements.id });
    if (rows.length === 0) throw notFound("Ubicación no encontrada");
    return { deleted: true };
  });
}

/** Active blocks with an enabled PDP placement — for editor context preview. */
export function listPdpPreviewBlocks(storeId: string) {
  return withStore(storeId, async (tx) => {
    const instances = await tx
      .select()
      .from(schema.blockInstances)
      .where(and(eq(schema.blockInstances.storeId, storeId), eq(schema.blockInstances.status, "active")));

    const placements = await tx
      .select()
      .from(schema.placements)
      .where(
        and(
          eq(schema.placements.storeId, storeId),
          eq(schema.placements.location, "pdp"),
          eq(schema.placements.enabled, true),
        ),
      );

    const placementByInstance = new Map<string, (typeof placements)[number]>();
    for (const p of placements) {
      const prev = placementByInstance.get(p.blockInstanceId);
      if (!prev || p.priority > prev.priority) placementByInstance.set(p.blockInstanceId, p);
    }

    return instances
      .filter((i) => placementByInstance.has(i.id))
      .map((i) => {
        const p = placementByInstance.get(i.id)!;
        return {
          id: i.id,
          name: i.name,
          definitionKey: i.definitionKey,
          structuralVariant: i.structuralVariant,
          theme: i.theme,
          config: i.config,
          placementId: p.id,
          priority: p.priority,
          anchor: p.anchor,
        };
      });
  });
}
