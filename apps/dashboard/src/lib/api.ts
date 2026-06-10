import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { logger, newRequestId } from "@nube/observability";
import { getStoreSession } from "./session";

/**
 * Small API helpers shared by route handlers: tenant gating, typed error envelopes
 * (matching the ApiError contract) and a wrapper that turns thrown errors into responses
 * while logging with a request id.
 */

export class ApiException extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiException";
  }
}

export function unauthorized(message = "No autenticado"): ApiException {
  return new ApiException(401, "unauthorized", message);
}
export function notFound(message = "No encontrado"): ApiException {
  return new ApiException(404, "not_found", message);
}
export function badRequest(message: string, details?: unknown): ApiException {
  return new ApiException(400, "bad_request", message, details);
}
export function unprocessable(message: string, details?: unknown): ApiException {
  return new ApiException(422, "validation_error", message, details);
}

export function zodToDetails(error: ZodError): unknown {
  return error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
}

/** Resolve the authenticated store id from the session, or throw 401. */
export async function requireStore(): Promise<string> {
  const storeId = await getStoreSession();
  if (!storeId) throw unauthorized();
  return storeId;
}

function errorResponse(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

/** Wrap a handler so thrown ApiExceptions/errors become clean JSON responses. */
export async function handle<T>(
  component: string,
  fn: (ctx: { log: ReturnType<typeof logger.child> }) => Promise<T>,
): Promise<Response> {
  const requestId = newRequestId();
  const log = logger.child({ component, request_id: requestId });
  try {
    const result = await fn({ log });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ApiException) {
      if (err.status >= 500) log.error(err.message, { err, code: err.code });
      else log.warn(err.message, { code: err.code });
      return errorResponse(err.status, err.code, err.message, err.details);
    }
    log.error("unhandled error", { err });
    return errorResponse(500, "internal_error", "Error interno");
  }
}
