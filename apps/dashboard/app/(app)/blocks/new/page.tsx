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
      const { id } = await api.createBlock({
        definition_key: def.key,
        preset: presetId,
        name: name.trim() || def.name,
      });
      router.push(`/blocks/${id}`);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo crear el bloque");
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl p-8">
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => router.push("/blocks")}>
        <ArrowLeft className="size-4" /> Volver
      </Button>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Nuevo bloque</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">
        Elegí un tipo de bloque y un preset. Vas a poder personalizarlo después.
      </p>

      {error && <p className="mb-4 text-sm text-[var(--destructive)]">{error}</p>}

      {!def ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {catalog.map((c) => (
            <Card key={c.key} className="cursor-pointer transition-shadow hover:shadow-md" onClick={() => setDef(c)}>
              <CardHeader>
                <CardTitle className="text-base">{c.name}</CardTitle>
                <CardDescription>{c.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setDef(null); setPresetId(null); }}>
                <ArrowLeft className="size-4" /> Cambiar tipo
              </Button>
              <span className="text-sm font-medium">{def.name}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {def.presets.map((p) => (
                <Card
                  key={p.id}
                  onClick={() => setPresetId(p.id)}
                  className={`cursor-pointer transition-all ${presetId === p.id ? "ring-2 ring-[var(--ring)]" : "hover:shadow-md"}`}
                >
                  <CardHeader>
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    {p.description && <CardDescription>{p.description}</CardDescription>}
                  </CardHeader>
                  <CardContent>
                    <div
                      className="h-16 rounded-md border"
                      style={{ background: p.theme.colors.surface ?? p.theme.colors.bg, borderColor: p.theme.colors.border }}
                    >
                      <div className="flex h-full items-center justify-center">
                        <span
                          className="rounded px-3 py-1 text-xs font-medium"
                          style={{ background: p.theme.colors.accent, color: p.theme.colors.accentText ?? "#fff" }}
                        >
                          {def.name}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Label htmlFor="name" className="mb-1.5 block">Nombre del bloque</Label>
              <Input id="name" value={name} placeholder={def.name} onChange={(e) => setName(e.target.value)} />
            </div>
            <Button disabled={!presetId || creating} onClick={create}>
              {creating && <Loader2 className="size-4 animate-spin" />}
              Crear bloque
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
