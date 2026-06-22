"use client";

import { useEffect, useState } from "react";
import { Trash2, Plus, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { ANCHOR_PRESETS, anchorPresetId, anchorPresetLabel, recommendedAnchorPresetId, type PlacementLocation } from "@nube/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ClientApiError, type PlacementDTO } from "@/lib/client";
import { TargetingControls } from "./targeting-controls";
import { ProductIdPicker } from "@/components/ui/product-picker";

const LOCATION_LABEL: Record<PlacementLocation, string> = {
  pdp: "Página de producto (PDP)",
  cart: "Carrito",
  global: "Todo el sitio (global)",
  checkout: "Checkout (Nube SDK)",
};
const COND_LABEL: Record<string, string> = { product: "Producto", category: "Categoría", tag: "Tag" };

type RenderMode = "inline" | "sticky" | "floating" | "overlay";
const RENDER_MODES: { value: RenderMode; label: string; hint: string }[] = [
  { value: "inline", label: "Inline (en el flujo)", hint: "Se inserta en la posición elegida del theme." },
  { value: "sticky", label: "Barra fija", hint: "Barra ancho completo fija arriba. La posición la da el modo, no el slot." },
  { value: "floating", label: "Flotante (esquina)", hint: "Botón/burbuja fija en una esquina. La posición la da el modo." },
  { value: "overlay", label: "Modal (overlay)", hint: "Un botón abre un modal; el botón usa la posición elegida." },
];
/** Whether the anchor/slot picker affects positioning for a given mode. */
const anchorApplies = (mode: RenderMode) => mode === "inline" || mode === "overlay";

function resolveAnchorValue(presetId: string, customSelector: string, location: PlacementLocation): string | null {
  if (presetId === "custom") {
    const trimmed = customSelector.trim();
    return trimmed || null;
  }
  const preset = ANCHOR_PRESETS[location].find((p) => p.id === presetId);
  if (!preset) return null;
  // Nube SDK checkout slots have no CSS selector — store the slot name itself as the anchor.
  if (preset.kind === "sdk" && preset.selector === null) return preset.id;
  return preset.selector ?? null;
}

function AnchorPicker({
  location,
  presetId,
  customSelector,
  onPresetChange,
  onCustomChange,
}: {
  location: PlacementLocation;
  presetId: string;
  customSelector: string;
  onPresetChange: (id: string) => void;
  onCustomChange: (value: string) => void;
}) {
  const presets = ANCHOR_PRESETS[location];
  const sdkPresets = presets.filter((p) => p.kind === "sdk");
  const legacyPresets = presets.filter((p) => p.kind === "legacy");
  const otherPresets = presets.filter((p) => !p.kind && p.id === "auto");
  const active = presetId === "custom" ? null : presets.find((p) => p.id === presetId);

  return (
    <div className="space-y-2">
      <Select value={presetId} onValueChange={onPresetChange}>
        <SelectTrigger><SelectValue placeholder="Posición en la página" /></SelectTrigger>
        <SelectContent className="max-h-80">
          {otherPresets.map((p) => (
            <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
          ))}
          {sdkPresets.length > 0 && (
            <>
              <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                Nube SDK (recomendado)
              </div>
              {sdkPresets.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  <span className="flex flex-col gap-0.5">
                    <span>{p.recommended ? `★ ${p.label}` : p.label}</span>
                    <span className="font-mono text-[10px] text-[var(--muted-foreground)]">{p.id}</span>
                  </span>
                </SelectItem>
              ))}
            </>
          )}
          {legacyPresets.length > 0 && (
            <>
              <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                Legacy (data-store / CSS)
              </div>
              {legacyPresets.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  <span className="flex flex-col gap-0.5">
                    <span>{p.label}</span>
                    {p.selector && (
                      <span className="font-mono text-[10px] text-[var(--muted-foreground)]">{p.selector}</span>
                    )}
                  </span>
                </SelectItem>
              ))}
            </>
          )}
          <SelectItem value="custom">Selector personalizado…</SelectItem>
        </SelectContent>
      </Select>
      {active && (
        <p className="text-xs text-[var(--muted-foreground)]">{active.description}</p>
      )}
      {presetId === "custom" && (
        <Input
          placeholder="Ej: #product-form, .mi-bloque"
          value={customSelector}
          onChange={(e) => onCustomChange(e.target.value)}
        />
      )}
    </div>
  );
}

export function PlacementEditor({
  blockId,
  supportedPlacements,
  onPdpPlacementChange,
  syncPdpAnchor,
}: {
  blockId: string;
  supportedPlacements: PlacementLocation[];
  onPdpPlacementChange?: (placement: PlacementDTO | null) => void;
  /** Keeps Ubicación tab in sync when anchor changes from the preview panel. */
  syncPdpAnchor?: string | null;
}) {
  const [placements, setPlacements] = useState<PlacementDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [location, setLocation] = useState<PlacementLocation>(supportedPlacements[0] ?? "pdp");
  const [condType, setCondType] = useState<"all" | "product" | "category" | "tag">("all");
  const [values, setValues] = useState<string[]>([]);
  const [valuesText, setValuesText] = useState("");
  const [anchorPreset, setAnchorPreset] = useState(() => recommendedAnchorPresetId(supportedPlacements[0] ?? "pdp"));
  const [customAnchor, setCustomAnchor] = useState("");
  const [renderMode, setRenderMode] = useState<RenderMode>("inline");
  const [adding, setAdding] = useState(false);
  const [savingAnchorId, setSavingAnchorId] = useState<string | null>(null);

  useEffect(() => {
    api.listPlacements(blockId).then((r) => setPlacements(r.placements)).catch(() => setError("No se pudieron cargar las ubicaciones")).finally(() => setLoading(false));
  }, [blockId]);

  useEffect(() => {
    if (!onPdpPlacementChange) return;
    const pdp = placements
      .filter((p) => p.location === "pdp" && p.enabled)
      .sort((a, b) => b.priority - a.priority)[0] ?? null;
    onPdpPlacementChange(pdp);
  }, [placements, onPdpPlacementChange]);

  useEffect(() => {
    if (syncPdpAnchor === undefined) return;
    setPlacements((list) => {
      const pdp = list
        .filter((p) => p.location === "pdp" && p.enabled)
        .sort((a, b) => b.priority - a.priority)[0];
      if (!pdp || pdp.anchor === syncPdpAnchor) return list;
      return list.map((p) => (p.id === pdp.id ? { ...p, anchor: syncPdpAnchor } : p));
    });
  }, [syncPdpAnchor]);

  async function add() {
    setAdding(true);
    setError(null);
    try {
      const resolvedValues =
        condType === "product"
          ? values
          : valuesText.split(",").map((v) => v.trim()).filter(Boolean);
      const conditions =
        condType === "all"
          ? []
          : [{ type: condType, op: "in" as const, values: resolvedValues }];
      const anchor = anchorApplies(renderMode) ? resolveAnchorValue(anchorPreset, customAnchor, location) : null;
      const created = await api.createPlacement(blockId, {
        location,
        rules: { match: "all", conditions },
        anchor,
        render_mode: renderMode,
        priority: 0,
        enabled: true,
      });
      setPlacements((p) => [...p, created]);
      setValues([]);
      setValuesText("");
      setCondType("all");
      setAnchorPreset(recommendedAnchorPresetId(location));
      setCustomAnchor("");
      setRenderMode("inline");
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo agregar la ubicación");
    } finally {
      setAdding(false);
    }
  }

  async function remove(id: string) {
    await api.deletePlacement(id).catch(() => undefined);
    setPlacements((p) => p.filter((x) => x.id !== id));
  }

  async function changeMode(placement: PlacementDTO, mode: RenderMode) {
    setError(null);
    setPlacements((list) => list.map((p) => (p.id === placement.id ? { ...p, renderMode: mode } : p)));
    try {
      await api.updatePlacement(placement.id, { render_mode: mode });
    } catch (e) {
      setPlacements((list) => list.map((p) => (p.id === placement.id ? { ...p, renderMode: placement.renderMode } : p)));
      setError(e instanceof ClientApiError ? e.message : "No se pudo actualizar el modo");
    }
  }

  async function changeAnchor(placement: PlacementDTO, presetId: string, custom: string) {
    setSavingAnchorId(placement.id);
    setError(null);
    try {
      const anchor = resolveAnchorValue(presetId, custom, placement.location);
      const updated = await api.updatePlacement(placement.id, { anchor });
      setPlacements((list) => list.map((p) => (p.id === placement.id ? { ...p, anchor: updated.anchor ?? null } : p)));
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo actualizar la posición");
    } finally {
      setSavingAnchorId(null);
    }
  }

  if (loading) return <Loader2 className="size-4 animate-spin" />;

  return (
    <div className="space-y-5">
      {error && <p className="text-sm text-[var(--destructive)]">{error}</p>}

      <div className="rounded-md border bg-[var(--muted)]/40 p-3 text-xs text-[var(--muted-foreground)]">
        Elegí <strong className="font-medium text-[var(--foreground)]">dónde</strong> aparece el bloque.
        Los <strong className="font-medium text-[var(--foreground)]">slots Nube SDK</strong> son los puntos oficiales del theme
        (recomendado: ★ Después de la descripción). Los hooks legacy como product-info pueden romper columnas en el layout.
        También podés arrastrar el bloque a una zona en la vista previa (modo Contexto PDP).
      </div>

      <div className="space-y-2">
        {placements.length === 0 && (
          <p className="text-sm text-[var(--muted-foreground)]">
            Sin ubicaciones todavía. El bloque no se mostrará hasta que agregues al menos una.
          </p>
        )}
        {placements.map((p) => (
          <PlacementRow
            key={p.id}
            placement={p}
            saving={savingAnchorId === p.id}
            onRemove={() => remove(p.id)}
            onAnchorChange={(presetId, custom) => changeAnchor(p, presetId, custom)}
            onModeChange={(mode) => changeMode(p, mode)}
          />
        ))}
      </div>

      <div className="space-y-3 rounded-md border p-4">
        <Label>Agregar ubicación</Label>
        <div className="grid grid-cols-2 gap-3">
          <Select value={location} onValueChange={(v) => { const loc = v as PlacementLocation; setLocation(loc); setAnchorPreset(recommendedAnchorPresetId(loc)); setCustomAnchor(""); }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {(supportedPlacements.includes("global") ? supportedPlacements : [...supportedPlacements, "global" as const]).map((l) => (
                <SelectItem key={l} value={l}>{LOCATION_LABEL[l]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={condType} onValueChange={(v) => { setCondType(v as typeof condType); setValues([]); setValuesText(""); }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las páginas</SelectItem>
              <SelectItem value="product">Por producto</SelectItem>
              <SelectItem value="category">Por categoría</SelectItem>
              <SelectItem value="tag">Por tag</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {condType === "product" && (
          <ProductIdPicker value={values} onChange={setValues} placeholder="Buscar productos…" />
        )}
        {(condType === "category" || condType === "tag") && (
          <Input
            placeholder="IDs separados por coma"
            value={valuesText}
            onChange={(e) => setValuesText(e.target.value)}
          />
        )}
        <div>
          <Label className="mb-2 block text-xs text-[var(--muted-foreground)]">Cómo se muestra</Label>
          <Select value={renderMode} onValueChange={(v) => setRenderMode(v as RenderMode)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {RENDER_MODES.map((m) => (
                <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">{RENDER_MODES.find((m) => m.value === renderMode)?.hint}</p>
        </div>
        {anchorApplies(renderMode) ? (
          <div>
            <Label className="mb-2 block text-xs text-[var(--muted-foreground)]">
              {renderMode === "overlay" ? "Posición del botón" : "Posición en la página"}
            </Label>
            <AnchorPicker
              location={location}
              presetId={anchorPreset}
              customSelector={customAnchor}
              onPresetChange={setAnchorPreset}
              onCustomChange={setCustomAnchor}
            />
          </div>
        ) : (
          <p className="text-xs text-[var(--muted-foreground)]">La posición la define el modo «{RENDER_MODES.find((m) => m.value === renderMode)?.label}» — no aplica un slot.</p>
        )}
        <Button size="sm" onClick={add} disabled={adding}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Agregar
        </Button>
      </div>
    </div>
  );
}

function PlacementRow({
  placement,
  saving,
  onRemove,
  onAnchorChange,
  onModeChange,
}: {
  placement: PlacementDTO;
  saving: boolean;
  onRemove: () => void;
  onAnchorChange: (presetId: string, custom: string) => void;
  onModeChange: (mode: RenderMode) => void;
}) {
  const mode = (placement.renderMode ?? "inline") as RenderMode;
  const initialPreset = anchorPresetId(placement.location, placement.anchor);
  const [presetId, setPresetId] = useState(initialPreset);
  const [custom, setCustom] = useState(initialPreset === "custom" ? (placement.anchor ?? "") : "");
  const [showTargeting, setShowTargeting] = useState(false);

  useEffect(() => {
    const next = anchorPresetId(placement.location, placement.anchor);
    setPresetId(next);
    setCustom(next === "custom" ? (placement.anchor ?? "") : "");
  }, [placement.anchor, placement.location]);

  function handlePresetChange(id: string) {
    setPresetId(id);
    if (id !== "custom") onAnchorChange(id, "");
  }

  function handleCustomBlur() {
    if (presetId === "custom") onAnchorChange("custom", custom);
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{LOCATION_LABEL[placement.location]}</Badge>
          <Badge variant="outline">{RENDER_MODES.find((m) => m.value === mode)?.label ?? mode}</Badge>
          {anchorApplies(mode) && (
            <Badge variant="outline">{anchorPresetLabel(placement.location, placement.anchor)}</Badge>
          )}
          <span className="text-xs text-[var(--muted-foreground)]">
            {placement.rules.conditions.length === 0
              ? "Todas las páginas"
              : placement.rules.conditions.map((c) => `${COND_LABEL[c.type] ?? c.type}: ${c.values.join(", ")}`).join(" · ")}
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={onRemove}>
          <Trash2 className="size-4" />
        </Button>
      </div>
      <div className="relative space-y-2">
        {saving && <Loader2 className="absolute right-0 top-2 size-4 animate-spin text-[var(--muted-foreground)]" />}
        <Select value={mode} onValueChange={(v) => onModeChange(v as RenderMode)}>
          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            {RENDER_MODES.map((m) => (
              <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {anchorApplies(mode) ? (
          <>
            <AnchorPicker
              location={placement.location}
              presetId={presetId}
              customSelector={custom}
              onPresetChange={handlePresetChange}
              onCustomChange={(v) => { setCustom(v); }}
            />
            {presetId === "custom" && (
              <Button variant="outline" size="sm" className="mt-2" onClick={handleCustomBlur}>
                Aplicar selector
              </Button>
            )}
          </>
        ) : (
          <p className="text-xs text-[var(--muted-foreground)]">La posición la define el modo — no aplica un slot.</p>
        )}
      </div>

      <div className="border-t pt-2">
        <button
          type="button"
          className="flex w-full items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          onClick={() => setShowTargeting((v) => !v)}
        >
          {showTargeting ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          Targeting client-side
          {placement.targeting && placement.targeting.type !== "all" && (
            <span className="ml-auto rounded bg-[var(--muted)] px-1.5 py-0.5 font-mono text-[10px]">
              {placement.targeting.type}
            </span>
          )}
        </button>
        {showTargeting && (
          <div className="mt-2">
            <TargetingControls
              placementId={placement.id}
              initialTargeting={placement.targeting}
            />
          </div>
        )}
      </div>
    </div>
  );
}
