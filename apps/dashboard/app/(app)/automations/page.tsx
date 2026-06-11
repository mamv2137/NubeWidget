"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { api, type AutomationDTO, type RecipeDTO, type RunDTO } from "@/lib/client";

export const dynamic = "force-dynamic";

const RUN_VARIANT: Record<string, "success" | "muted" | "secondary"> = {
  completed: "success",
  failed: "muted",
  running: "secondary",
};

export default function AutomationsPage() {
  const [recipes, setRecipes] = useState<RecipeDTO[]>([]);
  const [automations, setAutomations] = useState<AutomationDTO[]>([]);
  const [runs, setRuns] = useState<RunDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  async function refresh() {
    const [r, a, ru] = await Promise.all([api.recipes(), api.automations(), api.runs()]);
    setRecipes(r.recipes);
    setAutomations(a.automations);
    setRuns(ru.runs);
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  async function enable(recipeKey: string) {
    setBusy(recipeKey);
    try {
      await api.createAutomation({ recipe_key: recipeKey });
      await refresh();
    } finally {
      setBusy(null);
    }
  }
  async function toggle(a: AutomationDTO) {
    await api.setAutomationStatus(a.id, a.status === "active" ? "paused" : "active");
    await refresh();
  }
  async function remove(id: string) {
    await api.deleteAutomation(id);
    await refresh();
  }

  if (loading) {
    return <div className="p-8"><Loader2 className="size-5 animate-spin" /></div>;
  }

  const enabledKeys = new Set(automations.map((a) => a.recipeKey));

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Automatizaciones</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Recipes que reaccionan a la intención del comprador. La acción por defecto se puede ajustar luego.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Recipes disponibles</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {recipes.map((r) => (
            <Card key={r.key}>
              <CardHeader>
                <CardTitle className="text-base">{r.name}</CardTitle>
                {r.description && <CardDescription>{r.description}</CardDescription>}
              </CardHeader>
              <CardContent>
                <Button size="sm" variant={enabledKeys.has(r.key) ? "outline" : "default"} disabled={busy === r.key} onClick={() => enable(r.key)}>
                  {busy === r.key ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  {enabledKeys.has(r.key) ? "Activar otra" : "Activar"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Activas ({automations.length})</h2>
        {automations.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">Ninguna activa todavía.</p>
        ) : (
          automations.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="text-sm font-medium">{a.recipeName}</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  acciones: {a.actions.map((x) => x.type).join(", ") || "—"}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={a.status === "active"} onCheckedChange={() => toggle(a)} />
                <Button variant="ghost" size="sm" onClick={() => remove(a.id)}>Eliminar</Button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--muted-foreground)]">Historial de ejecuciones</h2>
        {runs.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">Sin ejecuciones aún.</p>
        ) : (
          <div className="space-y-2">
            {runs.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div className="flex items-center gap-3">
                  <Badge variant={RUN_VARIANT[r.status] ?? "muted"}>{r.status}</Badge>
                  <span>{r.recipeName}</span>
                  <span className="text-xs text-[var(--muted-foreground)]">
                    {r.actions.map((x) => `${x.actionType}:${x.status}`).join(" · ")}
                  </span>
                </div>
                <span className="text-xs text-[var(--muted-foreground)]">{new Date(r.startedAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
