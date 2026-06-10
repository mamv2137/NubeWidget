/**
 * @nube/observability — minimal structured logger.
 *
 * Zero-dependency on purpose: the same logger runs in Node (dashboard API) and in
 * the Edge runtime (`/runtime/v1/config`, `/ingest/v1/events`), where pino & friends
 * don't run. Every log line is a single JSON object carrying tenant + request context,
 * so it's greppable and ships cleanly to any log drain.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/** Context attached to every line emitted by a logger instance. */
export interface LogContext {
  /** internal store (tenant) id — present on any tenant-scoped operation. */
  store_id?: string;
  /** correlation id for a single request / job run. */
  request_id?: string;
  /** logical component, e.g. "oauth.callback", "ingest", "workflow.engine". */
  component?: string;
  [key: string]: unknown;
}

export interface Logger {
  readonly context: LogContext;
  child(extra: LogContext): Logger;
  debug(message: string, fields?: Record<string, unknown>): void;
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
}

function resolveMinLevel(): LogLevel {
  const fromEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.LOG_LEVEL as LogLevel | undefined;
  return fromEnv && fromEnv in LEVEL_ORDER ? fromEnv : "info";
}

function serializeError(value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  return value;
}

function emit(
  level: LogLevel,
  minLevel: LogLevel,
  context: LogContext,
  message: string,
  fields?: Record<string, unknown>,
): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) return;

  const normalizedFields = fields
    ? Object.fromEntries(
        Object.entries(fields).map(([k, v]) => [k, k === "err" || k === "error" ? serializeError(v) : v]),
      )
    : undefined;

  const line = {
    level,
    ts: new Date().toISOString(),
    msg: message,
    ...context,
    ...normalizedFields,
  };

  const out = level === "error" || level === "warn" ? console.error : console.log;
  out(JSON.stringify(line));
}

export function createLogger(context: LogContext = {}): Logger {
  const minLevel = resolveMinLevel();
  const self: Logger = {
    context,
    child(extra) {
      return createLogger({ ...context, ...extra });
    },
    debug(message, fields) {
      emit("debug", minLevel, context, message, fields);
    },
    info(message, fields) {
      emit("info", minLevel, context, message, fields);
    },
    warn(message, fields) {
      emit("warn", minLevel, context, message, fields);
    },
    error(message, fields) {
      emit("error", minLevel, context, message, fields);
    },
  };
  return self;
}

/** Generate a correlation id without external deps (works on edge & node). */
export function newRequestId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `req_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** Root logger with no tenant context; prefer `.child({ store_id, request_id })`. */
export const logger = createLogger({ component: "root" });
