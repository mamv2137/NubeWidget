/**
 * @nube/db — Drizzle schema + tenant-aware client.
 */
export * from "./schema";
export { db, withStore, withSystem, schema } from "./client";
export type { Database, Transaction } from "./client";

/** Re-export the query operators consumers need, so they don't depend on drizzle-orm directly. */
export { and, asc, desc, eq, gte, inArray, isNotNull, lte, or, sql } from "drizzle-orm";
