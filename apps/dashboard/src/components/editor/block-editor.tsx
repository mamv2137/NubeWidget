"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Check } from "lucide-react";
import type { ElementStyles, ThemeTokens } from "@nube/contracts";
import type { CatalogEntry } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, ClientApiError, type PlacementDTO } from "@/lib/client";
import { ContentFields } from "./content-fields";
import { StyleControls } from "./style-controls";
import { PlacementEditor } from "./placement-editor";
import { StaticPreview } from "./static-preview";
import { RuntimePreview } from "./runtime-preview";
import { ElementInspector } from "./element-inspector";
import { withDefaultTableConfig } from "./content-modal-defaults";
import { BlockMetrics } from "./block-metrics";
import { DeleteBlockButton } from "@/components/delete-block-button";

export interface EditorInstance {
  id: string;
  definitionKey: string;
  name: string;
  status: "active" | "inactive";
  structuralVariant: string;
  theme: ThemeTokens;
  config: Record<string, unknown>;
  elementStyles: ElementStyles;
}

const TABS = ["contenido", "estilo", "elementos", "ubicacion"] as const;

export function BlockEditor({ instance, catalog }: { instance: EditorInstance; catalog: CatalogEntry }) {
  const router = useRouter();
  const tabParam = useSearchParams().get("tab");
  const editableElements = catalog.editableElements ?? [];
  const hasElements = editableElements.length > 0;
  const useLivePreview =
    ["content-modal", "style-reel"].includes(instance.definitionKey) || hasElements;

  const validInitial = TABS.includes(tabParam as (typeof TABS)[number]) && (tabParam !== "elementos" || hasElements);
  const [activeTab, setActiveTab] = useState<string>(validInitial ? tabParam! : "contenido");
  const [name, setName] = useState(instance.name);
  const [status, setStatus] = useState(instance.status);
  const [variant, setVariant] = useState(instance.structuralVariant);
  const [theme, setTheme] = useState<ThemeTokens>(instance.theme);
  const [config, setConfig] = useState<Record<string, unknown>>(instance.config);
  const [elementStyles, setElementStyles] = useState<ElementStyles>(instance.elementStyles ?? {});
  const [selectedAtomId, setSelectedAtomId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pdpPlacement, setPdpPlacement] = useState<PlacementDTO | null>(null);

  const refreshPlacements = useCallback(() => {
    api
      .listPlacements(instance.id)
      .then((r) => {
        const pdp =
          r.placements
            .filter((p) => p.location === "pdp" && p.enabled)
            .sort((a, b) => b.priority - a.priority)[0] ?? null;
        setPdpPlacement(pdp);
      })
      .catch(() => undefined);
  }, [instance.id]);

  useEffect(() => {
    refreshPlacements();
  }, [refreshPlacements]);

  const snapshot = useMemo(
    () => JSON.stringify({ name, variant, theme, config, elementStyles }),
    [name, variant, theme, config, elementStyles],
  );
  const initial = useMemo(
    () => JSON.stringify({ name: instance.name, variant: instance.structuralVariant, theme: instance.theme, config: instance.config, elementStyles: instance.elementStyles ?? {} }),
    [instance],
  );
  const dirty = snapshot !== initial;

  function handleVariantChange(next: string) {
    setVariant(next);
    if (instance.definitionKey === "content-modal") {
      setConfig((prev) => withDefaultTableConfig(prev, next));
    }
  }

  async function save() {
    setSaving(true);
    setErrors([]);
    try {
      await api.updateBlock(instance.id, { name, structural_variant: variant, theme, config, element_styles: elementStyles });
      setSavedAt(new Date().toLocaleTimeString());
      router.refresh();
    } catch (e) {
      if (e instanceof ClientApiError) {
        const details = Array.isArray(e.details) ? (e.details as { path: string; message: string }[]) : [];
        setErrors(details.length ? details.map((d) => `${d.path}: ${d.message}`) : [e.message]);
      } else {
        setErrors(["No se pudo guardar"]);
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(next: boolean) {
    setErrors([]);
    const prev = status;
    setStatus(next ? "active" : "inactive");
    try {
      // Persist current edits first so activation validates the latest config.
      await api.updateBlock(instance.id, {
        name,
        structural_variant: variant,
        theme,
        config,
        element_styles: elementStyles,
        status: next ? "active" : "inactive",
      });
      router.refresh();
    } catch (e) {
      setStatus(prev);
      if (e instanceof ClientApiError) {
        const details = Array.isArray(e.details) ? (e.details as { path: string; message: string }[]) : [];
        setErrors(details.length ? details.map((d) => `${d.path}: ${d.message}`) : [e.message]);
      }
    }
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b px-6 py-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/blocks"><ArrowLeft className="size-4" /></Link>
          </Button>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8 w-64 font-medium" />
          <Badge variant={status === "active" ? "success" : "muted"}>{status === "active" ? "Activo" : "Borrador"}</Badge>
          {savedAt && !dirty && (
            <span className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]"><Check className="size-3" /> Guardado {savedAt}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="pub" className="text-xs text-[var(--muted-foreground)]">Publicar</Label>
            <Switch id="pub" checked={status === "active"} onCheckedChange={togglePublish} />
          </div>
          <Button onClick={save} disabled={saving || !dirty}>
            {saving && <Loader2 className="size-4 animate-spin" />} Guardar
          </Button>
          <DeleteBlockButton id={instance.id} name={name} redirectTo="/blocks" />
        </div>
      </header>

      {errors.length > 0 && (
        <div className="border-b bg-amber-50 px-6 py-2 text-sm text-amber-800">
          {errors.map((er, i) => <div key={i}>• {er}</div>)}
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[440px_1fr]">
        <div className="overflow-auto border-r p-5">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full">
              <TabsTrigger value="contenido" className="flex-1">Contenido</TabsTrigger>
              <TabsTrigger value="estilo" className="flex-1">Estilo</TabsTrigger>
              {hasElements && <TabsTrigger value="elementos" className="flex-1">Elementos</TabsTrigger>}
              <TabsTrigger value="ubicacion" className="flex-1">Ubicación</TabsTrigger>
            </TabsList>
            <TabsContent value="contenido">
              <ContentFields fields={catalog.contentFields} config={config} variant={variant} onChange={setConfig} />
            </TabsContent>
            <TabsContent value="estilo">
              <StyleControls
                theme={theme}
                variant={variant}
                variants={catalog.structuralVariants}
                contentFields={catalog.contentFields}
                onThemeChange={setTheme}
                onVariantChange={handleVariantChange}
              />
            </TabsContent>
            {hasElements && (
              <TabsContent value="elementos">
                <ElementInspector
                  elements={editableElements}
                  elementStyles={elementStyles}
                  selected={selectedAtomId}
                  onSelect={setSelectedAtomId}
                  onChange={setElementStyles}
                />
              </TabsContent>
            )}
            <TabsContent value="ubicacion">
              <PlacementEditor
                blockId={instance.id}
                supportedPlacements={catalog.supportedPlacements}
                onPdpPlacementChange={setPdpPlacement}
                syncPdpAnchor={pdpPlacement?.anchor}
              />
            </TabsContent>
          </Tabs>
        </div>

        <div className="flex flex-1 flex-col overflow-auto bg-[var(--muted)] p-6">
          <div className="mx-auto w-full max-w-[1280px]">
            {useLivePreview ? (
              <RuntimePreview
                instanceId={instance.id}
                definitionKey={instance.definitionKey}
                variant={variant}
                theme={theme}
                config={config}
                elementStyles={elementStyles}
                selectedAtomId={selectedAtomId}
                onSelectElement={hasElements ? (id) => { setSelectedAtomId(id); setActiveTab("elementos"); } : undefined}
                placementAnchor={pdpPlacement?.anchor}
                placementId={pdpPlacement?.id}
                placementPriority={pdpPlacement?.priority}
                onPlacementAnchorChange={(anchor) => {
                  setPdpPlacement((p) => (p ? { ...p, anchor } : p));
                  refreshPlacements();
                }}
                onPlacementsRefresh={refreshPlacements}
              />
            ) : (
              <StaticPreview definitionKey={instance.definitionKey} variant={variant} theme={theme} config={config} />
            )}
          </div>
          <p className="mx-auto mt-4 max-w-lg text-center text-xs text-[var(--muted-foreground)]">
            {useLivePreview
              ? "Vista previa interactiva con el runtime real · los eventos no se registran."
              : "Vista previa estática · los eventos no se registran."}
          </p>
          <BlockMetrics blockId={instance.id} />
        </div>
      </div>
    </div>
  );
}
