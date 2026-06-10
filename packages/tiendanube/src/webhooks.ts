import type { TiendanubeClient } from "./client";

/**
 * Webhook subscription helpers. We subscribe to the minimum set needed by the MVP.
 * Verification of inbound deliveries is in crypto.ts (verifyWebhookHmac).
 */

/** Tiendanube webhook events the app subscribes to on install. */
export const REQUIRED_WEBHOOK_EVENTS = ["app/uninstalled", "order/created", "order/paid"] as const;
export type WebhookEvent = (typeof REQUIRED_WEBHOOK_EVENTS)[number] | (string & {});

export interface WebhookResource {
  id: number;
  event: string;
  url: string;
}

export async function listWebhooks(client: TiendanubeClient): Promise<WebhookResource[]> {
  return client.get<WebhookResource[]>("/webhooks");
}

export async function subscribeWebhook(
  client: TiendanubeClient,
  event: WebhookEvent,
  url: string,
): Promise<WebhookResource> {
  return client.post<WebhookResource>("/webhooks", { event, url });
}

/** Idempotently ensure all required webhooks point at `callbackUrl`. */
export async function ensureRequiredWebhooks(
  client: TiendanubeClient,
  callbackUrl: string,
): Promise<void> {
  const existing = await listWebhooks(client).catch(() => [] as WebhookResource[]);
  const have = new Set(existing.filter((w) => w.url === callbackUrl).map((w) => w.event));
  await Promise.all(
    REQUIRED_WEBHOOK_EVENTS.filter((e) => !have.has(e)).map((e) =>
      subscribeWebhook(client, e, callbackUrl),
    ),
  );
}
