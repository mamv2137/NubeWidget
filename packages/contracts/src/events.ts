import { z } from "zod";
import {
  IsoTimestamp,
  PlacementLocation,
  SessionId,
  StoreId,
  Uuid,
  VisitorId,
} from "./common";

/**
 * Storefront event taxonomy. Adding a new event = add to this enum + classify it
 * in ACTIONABLE_EVENTS below. Nothing else in the system hardcodes event names.
 */
export const StorefrontEventType = z.enum([
  "block_viewed",
  "block_clicked",
  "block_submitted",
  "assisted_add_to_cart",
]);
export type StorefrontEventType = z.infer<typeof StorefrontEventType>;

/**
 * Passive vs actionable classification (Design D3).
 * Passive events go to rollups only; actionable events are metered against the plan.
 */
export const PASSIVE_EVENTS = ["block_viewed"] as const;
export const ACTIONABLE_EVENTS = [
  "block_clicked",
  "block_submitted",
  "assisted_add_to_cart",
] as const;

export function isActionableEvent(type: StorefrontEventType): boolean {
  return (ACTIONABLE_EVENTS as readonly string[]).includes(type);
}

/**
 * A single storefront event as emitted by the runtime. `event_id` is generated
 * client-side and used for idempotent ingestion.
 */
export const StorefrontEvent = z.object({
  event_id: Uuid,
  type: StorefrontEventType,
  store_id: StoreId,
  block_instance_id: Uuid,
  visitor_id: VisitorId,
  session_id: SessionId,
  location: PlacementLocation,
  product_id: z.string().optional(),
  /** block-specific, schema-validated downstream (e.g. submitted contact ref). */
  props: z.record(z.string(), z.unknown()).optional(),
  ts: IsoTimestamp,
});
export type StorefrontEvent = z.infer<typeof StorefrontEvent>;

/** The ingestion endpoint accepts a batch (beacon-friendly). */
export const StorefrontEventBatch = z.object({
  store_id: StoreId,
  events: z.array(StorefrontEvent).min(1).max(50),
});
export type StorefrontEventBatch = z.infer<typeof StorefrontEventBatch>;
