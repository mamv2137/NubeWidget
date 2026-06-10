import { z } from "zod";
import { StoreId } from "./common";
import { StorefrontEvent } from "./events";

/**
 * Internal domain events (Inngest). Names are namespaced `nube/...`. These decouple
 * ingestion from processing (rollup, metering, workflow evaluation) — Design D4.
 */

export const DomainEventName = z.enum([
  "nube/event.ingested",
  "nube/lead.captured",
  "nube/coupon.unlocked",
  "nube/store.installed",
  "nube/store.uninstalled",
]);
export type DomainEventName = z.infer<typeof DomainEventName>;

export const EventIngested = z.object({
  name: z.literal("nube/event.ingested"),
  data: StorefrontEvent,
});
export type EventIngested = z.infer<typeof EventIngested>;

export const StoreInstalled = z.object({
  name: z.literal("nube/store.installed"),
  data: z.object({ store_id: StoreId }),
});

export const StoreUninstalled = z.object({
  name: z.literal("nube/store.uninstalled"),
  data: z.object({ store_id: StoreId }),
});

export const LeadCaptured = z.object({
  name: z.literal("nube/lead.captured"),
  data: z.object({
    store_id: StoreId,
    block_instance_id: z.string().uuid(),
    email: z.string().email().optional(),
    whatsapp: z.string().optional(),
  }),
});

/**
 * Typed map consumed by Inngest's client generics. Keys MUST match DomainEventName.
 */
export type DomainEvents = {
  "nube/event.ingested": { data: z.infer<typeof StorefrontEvent> };
  "nube/store.installed": { data: { store_id: string } };
  "nube/store.uninstalled": { data: { store_id: string } };
  "nube/lead.captured": { data: z.infer<typeof LeadCaptured>["data"] };
  "nube/coupon.unlocked": { data: { store_id: string; couponCode: string } };
};
