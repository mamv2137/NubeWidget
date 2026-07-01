import type { ActionSpec, RecipeCondition, RecipeTrigger } from "@nube/contracts";

/**
 * Plain-language helpers that turn the technical recipe model (trigger /
 * conditions / actions) into copy a merchant can understand. Pure functions —
 * no React — so they can be reused across cards, the explainer modal and chips.
 */

type StorefrontEventType = "block_viewed" | "block_clicked" | "block_submitted" | "assisted_add_to_cart";

export type IconKey =
  | "view"
  | "click"
  | "submit"
  | "cart"
  | "email"
  | "webhook"
  | "whatsapp"
  | "coupon"
  | "toggle"
  | "filter";

/** Short noun used on chips/badges. */
export const EVENT_SHORT: Record<StorefrontEventType, string> = {
  block_viewed: "Vista del widget",
  block_clicked: "Clic en el widget",
  block_submitted: "Envío de datos",
  assisted_add_to_cart: "Agregó al carrito",
};

/** Verb phrase used inside sentences (continues "un visitante …"). */
const EVENT_PHRASE: Record<StorefrontEventType, string> = {
  block_viewed: "ve el widget",
  block_clicked: "hace clic en el widget",
  block_submitted: "deja sus datos en el widget",
  assisted_add_to_cart: "agrega un producto al carrito desde el widget",
};

const EVENT_ICON: Record<StorefrontEventType, IconKey> = {
  block_viewed: "view",
  block_clicked: "click",
  block_submitted: "submit",
  assisted_add_to_cart: "cart",
};

export function eventShort(evt: string): string {
  return EVENT_SHORT[evt as StorefrontEventType] ?? evt;
}

export function triggerIcon(trigger: RecipeTrigger): IconKey {
  return EVENT_ICON[trigger.event as StorefrontEventType] ?? "view";
}

/** Humanizes a duration in seconds, e.g. 1800 → "30 minutos", 86400 → "1 día". */
export function formatDuration(seconds: number): string {
  if (seconds % 86_400 === 0) {
    const d = seconds / 86_400;
    return d === 1 ? "1 día" : `${d} días`;
  }
  if (seconds % 3_600 === 0) {
    const h = seconds / 3_600;
    return h === 1 ? "1 hora" : `${h} horas`;
  }
  const m = Math.round(seconds / 60);
  return m === 1 ? "1 minuto" : `${m} minutos`;
}

/** One-line, human description of when the automation fires. */
export function triggerSummary(trigger: RecipeTrigger): string {
  switch (trigger.kind) {
    case "immediate":
      return `Apenas un visitante ${EVENT_PHRASE[trigger.event as StorefrontEventType]}.`;
    case "absence":
      return `Cuando un visitante ${EVENT_PHRASE[trigger.event as StorefrontEventType]} pero no ${EVENT_PHRASE[trigger.unless as StorefrontEventType]} en ${formatDuration(trigger.within)}.`;
    case "aggregate": {
      const base = `Cuando un visitante ${EVENT_PHRASE[trigger.event as StorefrontEventType]} al menos ${trigger.count} veces en ${formatDuration(trigger.within)}`;
      return trigger.unless
        ? `${base}, sin haber ${EVENT_PHRASE[trigger.unless as StorefrontEventType]}.`
        : `${base}.`;
    }
    default: {
      const _exhaustive: never = trigger;
      return _exhaustive;
    }
  }
}

/** Short label for the trigger "type" shown on a chip. */
export function triggerKindLabel(trigger: RecipeTrigger): string {
  switch (trigger.kind) {
    case "immediate":
      return "Inmediato";
    case "absence":
      return "Por inactividad";
    case "aggregate":
      return "Por repetición";
    default: {
      const _exhaustive: never = trigger;
      return _exhaustive;
    }
  }
}

// ── Actions ────────────────────────────────────────────────────────────────

export const ACTION_LABEL: Record<ActionSpec["type"], string> = {
  email: "Enviar un email",
  webhook_out: "Llamar a un webhook",
  whatsapp_link: "Generar enlace de WhatsApp",
  activate_coupon: "Activar un cupón",
  toggle_block: "Mostrar u ocultar un widget",
};

export const ACTION_ICON: Record<ActionSpec["type"], IconKey> = {
  email: "email",
  webhook_out: "webhook",
  whatsapp_link: "whatsapp",
  activate_coupon: "coupon",
  toggle_block: "toggle",
};

export function actionLabel(type: string): string {
  return ACTION_LABEL[type as ActionSpec["type"]] ?? type;
}

export function actionIcon(type: string): IconKey {
  return ACTION_ICON[type as ActionSpec["type"]] ?? "webhook";
}

const EMAIL_TO_LABEL: Record<string, string> = {
  merchant: "a vos (dueño de la tienda)",
  lead: "al visitante",
  custom: "a un email personalizado",
};

/** Human description of what the action will do. */
export function actionSummary(action: ActionSpec): string {
  switch (action.type) {
    case "email":
      return `Enviar un email ${EMAIL_TO_LABEL[action.to] ?? ""} con el asunto “${action.subject}”.`;
    case "webhook_out":
      return `Hacer una petición ${action.method ?? "POST"} a ${action.url}.`;
    case "whatsapp_link":
      return `Generar un enlace de WhatsApp al ${action.phone}.`;
    case "activate_coupon":
      return `Activar el cupón ${action.couponCode}.`;
    case "toggle_block":
      return `${action.visible ? "Mostrar" : "Ocultar"} un widget en la tienda.`;
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

// ── Conditions ───────────────────────────────────────────────────────────────

const OP_LABEL: Record<RecipeCondition["op"], string> = {
  exists: "tiene valor",
  eq: "es igual a",
  neq: "es distinto de",
};

export function conditionSummary(c: RecipeCondition): string {
  const value = c.op === "exists" ? "" : ` “${String(c.value)}”`;
  return `Si “${c.path}” ${OP_LABEL[c.op]}${value}`;
}

// ── Availability (honest runtime status) ─────────────────────────────────────

export type AvailabilityLevel = "ready" | "config" | "soon";

export interface Availability {
  level: AvailabilityLevel;
  note: string | null;
}

/** Flags recipes/actions that won't run as-is so we don't mislead merchants. */
export function recipeAvailability(trigger: RecipeTrigger, actions: ActionSpec[]): Availability {
  if (trigger.kind === "absence") {
    return {
      level: "soon",
      note: "Los disparadores por inactividad se habilitan muy pronto. Podés configurarla y la activamos sola cuando esté lista.",
    };
  }
  if (actions.some((a) => a.type === "activate_coupon")) {
    return {
      level: "soon",
      note: "Activar cupones automáticamente requiere conectar la API de cupones de Tiendanube (en camino).",
    };
  }
  if (actions.some((a) => a.type === "webhook_out" && /example\.com/.test(a.url))) {
    return {
      level: "config",
      note: "Configurá la URL de tu webhook antes de activarla.",
    };
  }
  if (actions.some((a) => a.type === "email")) {
    return {
      level: "ready",
      note: "Requiere tener configurado el envío de emails. Revisá el destinatario antes de activar.",
    };
  }
  return { level: "ready", note: null };
}

export const AVAILABILITY_BADGE: Record<AvailabilityLevel, { label: string; variant: "success" | "secondary" | "muted" }> =
  {
    ready: { label: "Lista para usar", variant: "success" },
    config: { label: "Requiere ajustes", variant: "secondary" },
    soon: { label: "Muy pronto", variant: "muted" },
  };
