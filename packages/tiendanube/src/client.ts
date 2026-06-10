import { TIENDANUBE, userAgent } from "./config";

/**
 * Thin authenticated REST client for one store. Uses the Tiendanube-specific
 * `Authentication: bearer` header and a descriptive User-Agent (both required).
 * A 401 means the token was invalidated (uninstall/reinstall) — callers should
 * mark the store uninstalled.
 */
export class TiendanubeApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: string,
  ) {
    super(message);
    this.name = "TiendanubeApiError";
  }
  get isAuthError(): boolean {
    return this.status === 401;
  }
}

export interface TiendanubeClientOptions {
  storeId: string;
  accessToken: string;
  fetchImpl?: typeof fetch;
}

export class TiendanubeClient {
  private readonly base: string;
  private readonly token: string;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: TiendanubeClientOptions) {
    this.base = TIENDANUBE.apiBase(opts.storeId);
    this.token = opts.accessToken;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  private headers(): Record<string, string> {
    return {
      Authentication: `bearer ${this.token}`,
      "User-Agent": userAgent(),
      "content-type": "application/json",
      accept: "application/json",
    };
  }

  async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await this.fetchImpl(`${this.base}${path}`, {
      ...init,
      headers: { ...this.headers(), ...(init?.headers as Record<string, string> | undefined) },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new TiendanubeApiError(`Tiendanube API ${res.status} on ${path}`, res.status, text);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "GET" });
  }
  post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(path, { method: "POST", body: JSON.stringify(body) });
  }
  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }
}
