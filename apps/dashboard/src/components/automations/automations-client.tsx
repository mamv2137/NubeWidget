"use client";

import { useState, type ComponentType } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Loader2,
  Mail,
  MessageCircle,
  MousePointerClick,
  Send,
  Settings2,
  ShoppingCart,
  Ticket,
  ToggleRight,
  Trash2,
  Webhook,
  Wand2,
  XCircle,
  Zap,
  type LucideProps,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  actionIcon,
  actionLabel,
  AVAILABILITY_BADGE,
  eventShort,
  recipeAvailability,
  triggerIcon,
  triggerKindLabel,
  type IconKey,
} from "@/lib/automations-copy";
import { api, type AutomationDTO, type BlockSummary, type RecipeDTO, type RunDTO } from "@/lib/client";
import { cn } from "@/lib/utils";
import { RecipeDialog } from "./recipe-dialog";

const ICONS: Record<IconKey, ComponentType<LucideProps>> = {
  view: Eye,
  click: MousePointerClick,
  submit: Send,
  cart: ShoppingCart,
  email: Mail,
  webhook: Webhook,
  whatsapp: MessageCircle,
  coupon: Ticket,
  toggle: ToggleRight,
  filter: Filter,
};

function Chip({ icon, children }: { icon?: IconKey; children: React.ReactNode }) {
  const Icon = icon ? ICONS[icon] : null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {Icon && <Icon className="size-3" aria-hidden />}
      {children}
    </span>
  );
}

export function AutomationsClient() {
  const qc = useQueryClient();
  const recipesQ = useQuery({ queryKey: ["recipes"], queryFn: () => api.recipes() });
  const autoQ = useQuery({ queryKey: ["automations"], queryFn: () => api.automations() });
  const runsQ = useQuery({ queryKey: ["automation-runs"], queryFn: () => api.runs() });
  const widgetsQ = useQuery({ queryKey: ["widgets-min"], queryFn: () => api.blocks() });

  const createM = useMutation({
    mutationFn: api.createAutomation,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["automations"] });
      qc.invalidateQueries({ queryKey: ["automation-runs"] });
    },
  });
  const statusM = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "active" | "paused" }) => api.setAutomationStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["automations"] }),
  });
  const deleteM = useMutation({
    mutationFn: (id: string) => api.deleteAutomation(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["automations"] }),
  });

  const recipes = recipesQ.data?.recipes ?? [];
  const automations = autoQ.data?.automations ?? [];
  const runs = runsQ.data?.runs ?? [];
  const widgets = widgetsQ.data?.blocks ?? [];
  const widgetName = new Map(widgets.map((w) => [w.id, w.name]));

  const countByRecipe = automations.reduce<Record<string, number>>((acc, a) => {
    acc[a.recipeKey] = (acc[a.recipeKey] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
            <Zap className="size-4" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">Automatizaciones</h1>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Reaccioná automáticamente a lo que hacen tus visitantes. Elegí una plantilla, mirá cómo funciona y
          personalizá la acción antes de activarla.
        </p>
      </header>

      {/* Tus automatizaciones */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">Tus automatizaciones</h2>
          {automations.length > 0 && <Badge variant="secondary">{automations.length}</Badge>}
        </div>

        {autoQ.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : automations.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                <Zap className="size-5" />
              </span>
              <p className="text-sm font-medium">Todavía no tenés automatizaciones activas</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Activá una plantilla de abajo para empezar a recuperar ventas y leads en piloto automático.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {automations.map((a) => (
              <AutomationCard
                key={a.id}
                automation={a}
                scopeName={a.blockInstanceId ? widgetName.get(a.blockInstanceId) ?? "Widget" : null}
                toggling={statusM.isPending}
                onToggle={(status) => statusM.mutate({ id: a.id, status })}
                onDelete={() => deleteM.mutateAsync(a.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Plantillas */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Plantillas</h2>
        {recipesQ.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-44 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((r) => (
              <RecipeCard
                key={r.key}
                recipe={r}
                widgets={widgets}
                activeCount={countByRecipe[r.key] ?? 0}
                onActivate={(input) => createM.mutateAsync(input).then(() => undefined)}
              />
            ))}
            <CustomAutomationCard />
          </div>
        )}
      </section>

      {/* Actividad reciente */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Actividad reciente</h2>
        {runsQ.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : runs.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Cuando una automatización se ejecute, vas a ver acá el detalle de cada corrida.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {runs.map((r) => (
              <RunRow key={r.id} run={r} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ── Recipe (template) card ───────────────────────────────────────────────────

function RecipeCard({
  recipe,
  widgets,
  activeCount,
  onActivate,
}: {
  recipe: RecipeDTO;
  widgets: BlockSummary[];
  activeCount: number;
  onActivate: (input: Parameters<typeof api.createAutomation>[0]) => Promise<void>;
}) {
  const TriggerIcon = ICONS[triggerIcon(recipe.trigger)];
  const primaryAction = recipe.defaultActions[0]!;
  const availability = recipeAvailability(recipe.trigger, recipe.defaultActions);
  const badge = AVAILABILITY_BADGE[availability.level];

  return (
    <Card className="flex flex-col">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
            <TriggerIcon className="size-[18px]" />
          </span>
          <Badge variant={badge.variant} className="shrink-0">
            {badge.label}
          </Badge>
        </div>
        <CardTitle className="text-base">{recipe.name}</CardTitle>
        <CardDescription className="line-clamp-2">{recipe.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-1.5">
        <Chip icon={triggerIcon(recipe.trigger)}>{triggerKindLabel(recipe.trigger)}</Chip>
        <Chip icon={actionIcon(primaryAction.type)}>{actionLabel(primaryAction.type)}</Chip>
      </CardContent>
      <CardFooter className="mt-auto flex-col items-stretch gap-2">
        {activeCount > 0 && (
          <p className="text-xs text-muted-foreground">
            Ya tenés {activeCount} activa{activeCount > 1 ? "s" : ""} con esta plantilla.
          </p>
        )}
        <RecipeDialog
          recipe={recipe}
          widgets={widgets}
          onActivate={onActivate}
          trigger={
            <Button variant={activeCount > 0 ? "outline" : "default"} className="w-full">
              <Settings2 className="size-4" />
              {activeCount > 0 ? "Configurar otra" : "Ver y configurar"}
            </Button>
          }
        />
      </CardFooter>
    </Card>
  );
}

// ── Active automation card ───────────────────────────────────────────────────

function AutomationCard({
  automation,
  scopeName,
  toggling,
  onToggle,
  onDelete,
}: {
  automation: AutomationDTO;
  scopeName: string | null;
  toggling: boolean;
  onToggle: (status: "active" | "paused") => void;
  onDelete: () => Promise<unknown>;
}) {
  const active = automation.status === "active";
  const primaryAction = automation.actions[0];
  return (
    <Card className={cn(!active && "opacity-80")}>
      <CardHeader className="gap-2 pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{automation.recipeName}</CardTitle>
          <Badge variant={active ? "success" : "muted"} className="shrink-0">
            {active ? "Activa" : "Pausada"}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip>{scopeName ? scopeName : "Todos los widgets"}</Chip>
          {primaryAction && <Chip icon={actionIcon(primaryAction.type)}>{actionLabel(primaryAction.type)}</Chip>}
        </div>
      </CardHeader>
      <CardFooter className="justify-between pt-0">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <Switch checked={active} disabled={toggling} onCheckedChange={(c) => onToggle(c ? "active" : "paused")} />
          {active ? "Activada" : "Pausada"}
        </label>
        <ConfirmDelete name={automation.recipeName} onConfirm={onDelete} />
      </CardFooter>
    </Card>
  );
}

function ConfirmDelete({ name, onConfirm }: { name: string; onConfirm: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
          <Trash2 className="size-4" />
          Eliminar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Eliminar automatización</DialogTitle>
          <DialogDescription>
            Se eliminará “{name}”. Esta acción no se puede deshacer; el historial de ejecuciones también se borra.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Custom automation (informational) ────────────────────────────────────────

function CustomAutomationCard() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center transition-colors hover:border-brand hover:bg-brand/5"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
            <Wand2 className="size-[18px]" />
          </span>
          <span className="text-sm font-medium">¿Necesitás algo distinto?</span>
          <span className="text-xs text-muted-foreground">Automatización personalizada</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Automatizaciones personalizadas</DialogTitle>
          <DialogDescription>
            Hoy podés adaptar cualquier plantilla a tu caso, y muy pronto vas a poder crear flujos desde cero.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <p className="font-medium text-foreground">Ya disponible</p>
            <ul className="space-y-1 text-muted-foreground">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Personalizar la acción de cualquier plantilla (email, webhook, WhatsApp, etc.).
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Limitar la automatización a un widget específico o aplicarla a todos.
              </li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <p className="font-medium text-foreground">En camino</p>
            <ul className="space-y-1 text-muted-foreground">
              <li className="flex gap-2">
                <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                Constructor visual de flujos (estilo grafo) para combinar disparadores, condiciones y acciones a
                medida.
              </li>
            </ul>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Entendido</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Run history row ──────────────────────────────────────────────────────────

const RUN_STATUS: Record<RunDTO["status"], { label: string; icon: ComponentType<LucideProps>; className: string }> = {
  completed: { label: "Completada", icon: CheckCircle2, className: "bg-emerald-100 text-emerald-700" },
  running: { label: "En curso", icon: Loader2, className: "bg-blue-100 text-blue-700" },
  failed: { label: "Falló", icon: XCircle, className: "bg-red-100 text-red-700" },
};

const ACTION_STATUS_DOT: Record<string, string> = {
  success: "bg-emerald-500",
  failed: "bg-red-500",
  skipped: "bg-amber-400",
};

function RunRow({ run }: { run: RunDTO }) {
  const status = RUN_STATUS[run.status];
  const StatusIcon = status.icon;
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", status.className)}>
          <StatusIcon className={cn("size-4", run.status === "running" && "animate-spin")} />
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{run.recipeName}</div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {run.context?.event_type && <span>{eventShort(run.context.event_type)}</span>}
            {run.actions.map((a, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                <span className={cn("size-1.5 rounded-full", ACTION_STATUS_DOT[a.status] ?? "bg-muted-foreground")} />
                {actionLabel(a.actionType)}
              </span>
            ))}
          </div>
          {run.error && (
            <div className="mt-1 flex items-center gap-1 text-xs text-destructive">
              <AlertTriangle className="size-3" />
              {run.error}
            </div>
          )}
        </div>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground sm:text-right">
        {new Date(run.startedAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
      </span>
    </div>
  );
}
