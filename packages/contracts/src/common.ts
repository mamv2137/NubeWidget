import { z } from "zod";

/**
 * Shared primitives used across surfaces (dashboard, runtime, workflow engine).
 * Everything here is intentionally framework-agnostic.
 */

/** Internal UUID (our own ids). */
export const Uuid = z.string().uuid();

/** Tiendanube store id (their numeric `user_id`, kept as string for safety). */
export const TiendanubeStoreId = z.string().min(1);

/** Our tenant id is the internal store row id (uuid). */
export const StoreId = Uuid;

/** Placement locations supported in the MVP. */
export const PlacementLocation = z.enum(["pdp", "cart"]);
export type PlacementLocation = z.infer<typeof PlacementLocation>;

/** ISO-8601 timestamp string. */
export const IsoTimestamp = z.string().datetime();

/**
 * A duration expressed in seconds. Used by recipe time windows
 * (e.g. "no add-to-cart within 30 minutes" => 1800).
 */
export const DurationSeconds = z.number().int().positive();
export type DurationSeconds = z.infer<typeof DurationSeconds>;

/** Anonymous storefront identifiers (no PII). */
export const VisitorId = z.string().min(1).max(128);
export const SessionId = z.string().min(1).max(128);
