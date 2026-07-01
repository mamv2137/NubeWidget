"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { ActionSpec } from "@nube/contracts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  actionSummary,
  AVAILABILITY_BADGE,
  conditionSummary,
  recipeAvailability,
  triggerSummary,
} from "@/lib/automations-copy";
import type { BlockSummary, RecipeDTO } from "@/lib/client";
import { RecipeFlow } from "./recipe-flow";

type EmailAction = Extract<ActionSpec, { type: "email" }>;
type WebhookOutAction = Extract<ActionSpec, { type: "webhook_out" }>;
type WhatsappLinkAction = Extract<ActionSpec, { type: "whatsapp_link" }>;
type ToggleBlockAction = Extract<ActionSpec, { type: "toggle_block" }>;

interface RecipeDialogProps {
  recipe: RecipeDTO;
  widgets: BlockSummary[];
  trigger: ReactNode;
  onActivate: (input: {
    recipe_key: string;
    block_instance_id?: string;
    actionsOverride: ActionSpec[];
  }) => Promise<void>;
}

const ALL_WIDGETS = "__all__";

export function RecipeDialog({ recipe, widgets, trigger, onActivate }: RecipeDialogProps) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<string>(ALL_WIDGETS);
  const [action, setAction] = useState<ActionSpec>(() => structuredClone(recipe.defaultActions[0]!));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availability = useMemo(
    () => recipeAvailability(recipe.trigger, [action]),
    [recipe.trigger, action],
  );
  const badge = AVAILABILITY_BADGE[availability.level];

  function reset() {
    setScope(ALL_WIDGETS);
    setAction(structuredClone(recipe.defaultActions[0]!));
    setError(null);
  }

  async function handleActivate() {
    setSubmitting(true);
    setError(null);
    try {
      await onActivate({
        recipe_key: recipe.key,
        block_instance_id: scope === ALL_WIDGETS ? undefined : scope,
        actionsOverride: [action],
      });
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo activar la automatización.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-xl gap-0 overflow-y-auto p-0">
        <DialogHeader className="gap-2 border-b p-6 pb-4">
          <div className="flex items-start justify-between gap-3">
            <DialogTitle>{recipe.name}</DialogTitle>
            <Badge variant={badge.variant} className="shrink-0">
              {badge.label}
            </Badge>
          </div>
          <DialogDescription>{recipe.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 p-6">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cómo funciona</h3>
            <RecipeFlow trigger={recipe.trigger} conditions={recipe.conditions} actions={[action]} />
            <ul className="space-y-1.5 pt-1 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <span className="text-brand">1.</span>
                {triggerSummary(recipe.trigger)}
              </li>
              {recipe.conditions.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-amber-600">·</span>
                  {conditionSummary(c)}.
                </li>
              ))}
              <li className="flex gap-2">
                <span className="text-emerald-600">2.</span>
                {actionSummary(action)}
              </li>
            </ul>
          </section>

          {availability.note && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {availability.note}
            </p>
          )}

          <section className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Configuración</h3>

            <div className="space-y-1.5">
              <Label htmlFor="scope">Aplicar a</Label>
              <Select value={scope} onValueChange={setScope}>
                <SelectTrigger id="scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_WIDGETS}>Todos los widgets</SelectItem>
                  {widgets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Elegí un widget puntual o dejalo en todos para que reaccione a cualquiera.
              </p>
            </div>

            <ActionFields action={action} onChange={setAction} widgets={widgets} />
          </section>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="border-t p-6 pt-4">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
            Cancelar
          </Button>
          <Button onClick={handleActivate} disabled={submitting}>
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            Activar automatización
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Per-action configuration fields ──────────────────────────────────────────

function ActionFields({
  action,
  onChange,
  widgets,
}: {
  action: ActionSpec;
  onChange: (a: ActionSpec) => void;
  widgets: BlockSummary[];
}) {
  switch (action.type) {
    case "email":
      return <EmailFields action={action} onChange={onChange} />;
    case "webhook_out":
      return <WebhookFields action={action} onChange={onChange} />;
    case "whatsapp_link":
      return <WhatsappFields action={action} onChange={onChange} />;
    case "toggle_block":
      return <ToggleBlockFields action={action} onChange={onChange} widgets={widgets} />;
    case "activate_coupon":
      return (
        <div className="space-y-1.5">
          <Label htmlFor="coupon">Código de cupón</Label>
          <Input
            id="coupon"
            value={action.couponCode}
            onChange={(e) => onChange({ ...action, couponCode: e.target.value })}
          />
        </div>
      );
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

function EmailFields({ action, onChange }: { action: EmailAction; onChange: (a: EmailAction) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email-to">Enviar a</Label>
        <Select value={action.to} onValueChange={(v) => onChange({ ...action, to: v as EmailAction["to"] })}>
          <SelectTrigger id="email-to">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="merchant">A vos (dueño de la tienda)</SelectItem>
            <SelectItem value="lead">Al visitante</SelectItem>
            <SelectItem value="custom">A un email personalizado</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {action.to === "custom" && (
        <div className="space-y-1.5">
          <Label htmlFor="email-custom">Email de destino</Label>
          <Input
            id="email-custom"
            type="email"
            placeholder="hola@tutienda.com"
            value={action.customTo ?? ""}
            onChange={(e) => onChange({ ...action, customTo: e.target.value })}
          />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="email-subject">Asunto</Label>
        <Input
          id="email-subject"
          value={action.subject}
          onChange={(e) => onChange({ ...action, subject: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email-body">Mensaje</Label>
        <Textarea
          id="email-body"
          rows={3}
          value={action.body}
          onChange={(e) => onChange({ ...action, body: e.target.value })}
        />
      </div>
    </div>
  );
}

function WebhookFields({ action, onChange }: { action: WebhookOutAction; onChange: (a: WebhookOutAction) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="hook-url">URL del webhook</Label>
        <Input
          id="hook-url"
          type="url"
          placeholder="https://tu-servicio.com/webhook"
          value={action.url}
          onChange={(e) => onChange({ ...action, url: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="hook-method">Método</Label>
        <Select
          value={action.method ?? "POST"}
          onValueChange={(v) => onChange({ ...action, method: v as WebhookOutAction["method"] })}
        >
          <SelectTrigger id="hook-method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="POST">POST</SelectItem>
            <SelectItem value="PUT">PUT</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function WhatsappFields({ action, onChange }: { action: WhatsappLinkAction; onChange: (a: WhatsappLinkAction) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="wa-phone">Teléfono (con código de país)</Label>
        <Input
          id="wa-phone"
          placeholder="+5491122334455"
          value={action.phone}
          onChange={(e) => onChange({ ...action, phone: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wa-message">Mensaje</Label>
        <Textarea
          id="wa-message"
          rows={3}
          value={action.message}
          onChange={(e) => onChange({ ...action, message: e.target.value })}
        />
      </div>
    </div>
  );
}

function ToggleBlockFields({
  action,
  onChange,
  widgets,
}: {
  action: ToggleBlockAction;
  onChange: (a: ToggleBlockAction) => void;
  widgets: BlockSummary[];
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="toggle-target">Widget objetivo</Label>
        <Select
          value={action.targetInstanceId || undefined}
          onValueChange={(v) => onChange({ ...action, targetInstanceId: v })}
        >
          <SelectTrigger id="toggle-target">
            <SelectValue placeholder="Elegí un widget" />
          </SelectTrigger>
          <SelectContent>
            {widgets.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="toggle-visible">Qué hacer</Label>
        <Select
          value={action.visible ? "show" : "hide"}
          onValueChange={(v) => onChange({ ...action, visible: v === "show" })}
        >
          <SelectTrigger id="toggle-visible">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="show">Mostrar el widget</SelectItem>
            <SelectItem value="hide">Ocultar el widget</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
