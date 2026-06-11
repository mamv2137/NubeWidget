import { eq, schema, sql, withStore } from "@nube/db";
import type { Transaction } from "@nube/db";
import { isActionableEvent, type StorefrontEvent, type StorefrontEventBatch } from "@nube/contracts";

/**
 * Ingests a batch of storefront events. Idempotent by event_id. Only events for the given
 * (active) store and one of its known block instances are accepted — this keeps a public
 * endpoint from polluting other tenants. Rollups + actionable-event metering are updated
 * inline (cheap idempotent upserts); workflow evaluation is emitted to Inngest in F5.
 *
 * NOTE on counting: rollups/metering increment only for NEWLY inserted events, so retried
 * beacons (same event_id) never double-count.
 */

export interface IngestResult {
  accepted: number;
  deduped: number;
  rejected: number;
  /** newly-inserted events (deduped), for downstream workflow evaluation. */
  fresh: StorefrontEvent[];
}

function period(ts: string): string {
  return ts.slice(0, 7); // YYYY-MM
}
function day(ts: string): string {
  return ts.slice(0, 10); // YYYY-MM-DD
}

export async function ingestBatch(batch: StorefrontEventBatch): Promise<IngestResult> {
  const total = batch.events.length;

  return withStore(batch.store_id, async (tx) => {
    const storeRows = await tx
      .select({ id: schema.stores.id, status: schema.stores.status })
      .from(schema.stores)
      .where(eq(schema.stores.id, batch.store_id))
      .limit(1);
    const store = storeRows[0];
    if (!store || store.status !== "active") {
      return { accepted: 0, deduped: 0, rejected: total, fresh: [] };
    }

    const instances = await tx
      .select({ id: schema.blockInstances.id })
      .from(schema.blockInstances)
      .where(eq(schema.blockInstances.storeId, batch.store_id));
    const validInstance = new Set(instances.map((i) => i.id));

    const valid = batch.events.filter((e) => e.store_id === batch.store_id && validInstance.has(e.block_instance_id));
    if (valid.length === 0) return { accepted: 0, deduped: 0, rejected: total, fresh: [] };

    // Collapse duplicate event_ids WITHIN the batch so a repeated id can't inflate rollups.
    const uniqueValid = Array.from(new Map(valid.map((e) => [e.event_id, e])).values());

    const inserted = await tx
      .insert(schema.eventsRaw)
      .values(uniqueValid.map(toRow))
      .onConflictDoNothing({ target: schema.eventsRaw.eventId })
      .returning({ eventId: schema.eventsRaw.eventId });

    const newIds = new Set(inserted.map((r) => r.eventId));
    const fresh = uniqueValid.filter((e) => newIds.has(e.event_id));

    if (fresh.length > 0) {
      await applyRollups(tx, batch.store_id, fresh);
      await meterActionable(tx, batch.store_id, fresh);
    }

    return {
      accepted: fresh.length,
      deduped: valid.length - fresh.length,
      rejected: total - valid.length,
      fresh,
    };
  });
}

function toRow(e: StorefrontEvent) {
  return {
    eventId: e.event_id,
    storeId: e.store_id,
    blockInstanceId: e.block_instance_id,
    type: e.type,
    location: e.location,
    visitorId: e.visitor_id,
    sessionId: e.session_id,
    productId: e.product_id ?? null,
    props: e.props ?? null,
    occurredAt: new Date(e.ts),
  };
}

async function applyRollups(tx: Transaction, storeId: string, events: StorefrontEvent[]) {
  // aggregate increments by (block_instance_id, day, event_type)
  const buckets = new Map<string, { blockInstanceId: string; day: string; type: StorefrontEvent["type"]; n: number }>();
  for (const e of events) {
    const d = day(e.ts);
    const key = `${e.block_instance_id}|${d}|${e.type}`;
    const b = buckets.get(key) ?? { blockInstanceId: e.block_instance_id, day: d, type: e.type, n: 0 };
    b.n += 1;
    buckets.set(key, b);
  }
  for (const b of buckets.values()) {
    await tx
      .insert(schema.eventRollupsDaily)
      .values({ storeId, blockInstanceId: b.blockInstanceId, day: b.day, eventType: b.type, count: b.n })
      .onConflictDoUpdate({
        target: [
          schema.eventRollupsDaily.storeId,
          schema.eventRollupsDaily.blockInstanceId,
          schema.eventRollupsDaily.day,
          schema.eventRollupsDaily.eventType,
        ],
        set: { count: sql`${schema.eventRollupsDaily.count} + ${b.n}` },
      });
  }
}

async function meterActionable(tx: Transaction, storeId: string, events: StorefrontEvent[]) {
  const byPeriod = new Map<string, number>();
  for (const e of events) {
    if (!isActionableEvent(e.type)) continue;
    byPeriod.set(period(e.ts), (byPeriod.get(period(e.ts)) ?? 0) + 1);
  }
  for (const [p, n] of byPeriod) {
    await tx
      .insert(schema.usageCounters)
      .values({ storeId, period: p, metric: "actionable_events", count: n })
      .onConflictDoUpdate({
        target: [schema.usageCounters.storeId, schema.usageCounters.period, schema.usageCounters.metric],
        set: { count: sql`${schema.usageCounters.count} + ${n}` },
      });
  }
}
