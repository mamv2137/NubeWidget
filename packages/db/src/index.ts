/**
 * @nube/db — Drizzle schema + tenant-aware client.
 */
export * from "./schema";
export { db, withStore, withSystem, schema, dbProvider } from "./client";
export type { Database, Transaction } from "./client";
export { resolveProvider } from "./connection";
export type { DbProvider } from "./connection";

/** Re-export the query operators consumers need, so they don't depend on drizzle-orm directly. */
export { and, asc, desc, eq, gte, inArray, isNotNull, lte, or, sql } from "drizzle-orm";
