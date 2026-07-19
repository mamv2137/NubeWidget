"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Check } from "lucide-react";
import type { CatalogEntry } from "@nube/blocks";
import type { ThemeTokens } from "@nube/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { api, ClientApiError } from "@/lib/client";
import { StaticPreview } from "@/components/editor/static-preview";

function PreviewThumb({ entry, presetId }: { entry: CatalogEntry; presetId?: string }) {
  const preset = entry.presets.find((p) => p.id === presetId) ?? entry.presets[0];
  if (!preset) return <div className="h-[150px] rounded-md border bg-[var(--muted)]" />;
  return (
    <div className="pointer-events-none flex max-h-[200px] items-start justify-center overflow-hidden rounded-md border bg-[var(--muted)] p-4">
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
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const [presetId, setPresetId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.catalog().then((r) => setCatalog(r.blocks)).catch(() => setError("No se pudo cargar el catálogo"));
  }, []);

  function openModal(entry: CatalogEntry) {
    setSelected(entry);
    setPresetId(entry.presets[0]?.id ?? null);
    setName("");
    setError(null);
  }

  function closeModal() {
    if (creating) return;
    setSelected(null);
    setPresetId(null);
    setError(null);
  }

  async function create() {
    if (!selected || !presetId) return;
    setCreating(true);
    setError(null);
    try {
      const { id } = await api.createBlock({
        definition_key: selected.key,
        preset: presetId,
        name: name.trim() || selected.name,
      });
      router.push(`/app/widgets/${id}`);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo crear el widget");
      setCreating(false);
    }
  }

  const activePreset = selected?.presets.find((p) => p.id === presetId) ?? selected?.presets[0];

  return (
    <div className="mx-auto max-w-5xl">
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => router.push("/app/widgets")}>
        <ArrowLeft className="size-4" /> Volver
      </Button>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Nuevo widget</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">
        Elegí el tipo de widget que querés agregar a tu tienda.
      </p>

      {error && !selected && <p className="mb-4 text-sm text-[var(--destructive)]">{error}</p>}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.map((c) => (
          <button
            key={c.key}
            onClick={() => openModal(c)}
            className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] text-left transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <div className="pointer-events-none flex min-h-[140px] items-start justify-center overflow-hidden bg-[var(--muted)] p-4 transition-transform duration-300 group-hover:scale-[1.02]">
              <StaticPreview
                definitionKey={c.key}
                variant={c.presets[0]?.structuralVariant ?? "default"}
                theme={c.presets[0]?.theme ?? ({ colors: { bg: "#fff", text: "#111", accent: "#2563eb", accentText: "#fff" }, radius: "md", spacing: "md", shadow: "sm", animation: "fade", typography: { fontFamily: "inherit", headingWeight: "bold", bodyWeight: "normal" } } satisfies ThemeTokens)}
                config={c.presets[0]?.config ?? {}}
              />
            </div>
            <div className="px-4 py-3">
              <p className="text-sm font-semibold">{c.name}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-[var(--muted-foreground)]">{c.description}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Preset / name modal */}
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Preview */}
            {selected && activePreset && (
              <PreviewThumb entry={selected} presetId={activePreset.id} />
            )}

            {/* Preset selector — only if more than one preset */}
            {selected && selected.presets.length > 1 && (
              <div className="space-y-1.5">
                <Label className="text-xs text-[var(--muted-foreground)]">Estilo</Label>
                <div className="flex flex-wrap gap-2">
                  {selected.presets.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPresetId(p.id)}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        presetId === p.id
                          ? "border-[var(--ring)] bg-[var(--ring)] text-white"
                          : "border-[var(--border)] hover:border-[var(--ring)]"
                      }`}
                    >
                      {presetId === p.id && <Check className="size-3" />}
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="widget-name" className="text-xs text-[var(--muted-foreground)]">
                Nombre del widget <span className="text-[var(--muted-foreground)]">(opcional)</span>
              </Label>
              <Input
                id="widget-name"
                value={name}
                placeholder={selected?.name ?? ""}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") create(); }}
                autoFocus
              />
            </div>

            {error && <p className="text-sm text-[var(--destructive)]">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeModal} disabled={creating}>
              Cancelar
            </Button>
            <Button onClick={create} disabled={!presetId || creating}>
              {creating && <Loader2 className="size-4 animate-spin" />}
              Crear widget
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
