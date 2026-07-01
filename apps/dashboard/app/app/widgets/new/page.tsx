"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { CatalogEntry } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ClientApiError } from "@/lib/client";
import { StaticPreview } from "@/components/editor/static-preview";

/** Small, non-interactive preview thumbnail of a preset (how the widget will look). */
function PreviewThumb({ entry, presetId }: { entry: CatalogEntry; presetId?: string }) {
  const preset = entry.presets.find((p) => p.id === presetId) ?? entry.presets[0];
  if (!preset) return <div className="h-[150px] rounded-md border bg-[var(--muted)]" />;
  return (
    <div className="pointer-events-none flex max-h-[180px] items-center justify-center overflow-hidden rounded-md border bg-[var(--muted)] p-3">
      <StaticPreview
        definitionKey={entry.key}
        variant={preset.structuralVariant}
        theme={preset.theme}
        config={preset.config}
      />
    </div>
  );
}

export default function NewBlockPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);
  const [def, setDef] = useState<CatalogEntry | null>(null);
  const [presetId, setPresetId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.catalog().then((r) => setCatalog(r.blocks)).catch(() => setError("No se pudo cargar el catálogo"));
  }, []);

  async function create() {
    if (!def || !presetId) return;
    setCreating(true);
    setError(null);
    try {
      const { id } = await api.createBlock({ definition_key: def.key, preset: presetId, name: name.trim() || def.name });
      router.push(`/app/widgets/${id}`);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo crear el widget");
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => router.push("/app/widgets")}>
        <ArrowLeft className="size-4" /> Volver
      </Button>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Nuevo widget</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">
        Elegí un tipo de widget y un estilo. Así se va a ver en tu tienda (después lo personalizás).
      </p>

      {error && <p className="mb-4 text-sm text-[var(--destructive)]">{error}</p>}

      {!def ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.map((c) => (
            <Card key={c.key} className="cursor-pointer overflow-hidden transition-shadow hover:shadow-md" onClick={() => setDef(c)}>
              <PreviewThumb entry={c} />
              <CardHeader>
                <CardTitle className="text-base">{c.name}</CardTitle>
                <CardDescription className="line-clamp-2">{c.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => { setDef(null); setPresetId(null); }}>
              <ArrowLeft className="size-4" /> Cambiar tipo
            </Button>
            <span className="text-sm font-medium">{def.name}</span>
          </div>

          <div>
            <Label className="mb-2 block text-sm text-[var(--muted-foreground)]">Elegí un estilo</Label>
            <div className="grid gap-5 sm:grid-cols-2">
              {def.presets.map((p) => (
                <Card
                  key={p.id}
                  onClick={() => setPresetId(p.id)}
                  className={`cursor-pointer overflow-hidden transition-all ${presetId === p.id ? "ring-2 ring-[var(--ring)]" : "hover:shadow-md"}`}
                >
                  <PreviewThumb entry={def} presetId={p.id} />
                  <CardHeader>
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    {p.description && <CardDescription>{p.description}</CardDescription>}
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Label htmlFor="name" className="mb-1.5 block">Nombre del widget</Label>
              <Input id="name" value={name} placeholder={def.name} onChange={(e) => setName(e.target.value)} />
            </div>
            <Button disabled={!presetId || creating} onClick={create}>
              {creating && <Loader2 className="size-4 animate-spin" />}
              Crear widget
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
