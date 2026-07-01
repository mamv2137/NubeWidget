"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Check } from "lucide-react";
import type { ElementStyles, ThemeTokens } from "@nube/contracts";
import type { CatalogEntry } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { api, ClientApiError } from "@/lib/client";
import { ContentFields } from "./content-fields";
import { StyleControls } from "./style-controls";
import { PlacementEditor } from "./placement-editor";
import { StaticPreview } from "./static-preview";
import { RuntimePreview } from "./runtime-preview";
import { ElementInspector } from "./element-inspector";
import { withDefaultTableConfig } from "./content-modal-defaults";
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

type StepId = "contenido" | "diseno" | "elementos" | "ubicacion";

interface StepDef {
  id: StepId;
  label: string;
  hint: string;
}

const ADVANCED_KEY = "nw-editor-advanced";

/** Map legacy `?tab=` values to step ids for back-compat with old links. */
function paramToStep(param: string | null): StepId | null {
  switch (param) {
    case "contenido":
      return "contenido";
    case "estilo":
    case "diseno":
      return "diseno";
    case "elementos":
      return "elementos";
    case "ubicacion":
      return "ubicacion";
    default:
      return null;
  }
}

export function BlockEditor({ instance, catalog }: { instance: EditorInstance; catalog: CatalogEntry }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const stepParam = searchParams.get("step") ?? searchParams.get("tab");
  const editableElements = catalog.editableElements ?? [];
  const hasElements = editableElements.length > 0;
  const useLivePreview =
    ["content-modal", "style-reel"].includes(instance.definitionKey) || hasElements;

  const [advanced, setAdvanced] = useState(false);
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

  // Restore "advanced mode" preference; opening a ?step=elementos link also enables it.
  useEffect(() => {
    const wantsElements = paramToStep(stepParam) === "elementos";
    if (wantsElements && hasElements) {
      setAdvanced(true);
      setStepId("elementos");
      return;
    }
    try {
      if (localStorage.getItem(ADVANCED_KEY) === "1") setAdvanced(true);
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepParam, hasElements]);

  const steps: StepDef[] = useMemo(() => {
    const base: StepDef[] = [
      { id: "contenido", label: "Contenido", hint: "Qué muestra el widget" },
      { id: "diseno", label: "Diseño", hint: "Cómo se ve" },
    ];
    if (advanced && hasElements) {
      base.push({ id: "elementos", label: "Elementos", hint: "Estilo por elemento" });
    }
    base.push({ id: "ubicacion", label: "Ubicación", hint: "Dónde aparece" });
    return base;
  }, [advanced, hasElements]);

  const [stepId, setStepId] = useState<StepId>(() => {
    const fromParam = paramToStep(stepParam);
    if (fromParam && fromParam !== "elementos") return fromParam;
    return "contenido";
  });

  // Keep the active step valid when the step set changes (e.g. advanced mode off).
  useEffect(() => {
    if (!steps.some((s) => s.id === stepId)) setStepId("contenido");
  }, [steps, stepId]);

  const currentIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === stepId),
  );
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === steps.length - 1;

  function goTo(id: StepId) {
    setStepId(id);
  }
  function goNext() {
    const next = steps[currentIndex + 1];
    if (next) setStepId(next.id);
  }
  function goPrev() {
    const prev = steps[currentIndex - 1];
    if (prev) setStepId(prev.id);
  }

  function toggleAdvanced(next: boolean) {
    setAdvanced(next);
    try {
      localStorage.setItem(ADVANCED_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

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

  function selectElement(id: string) {
    if (!hasElements) return;
    if (!advanced) toggleAdvanced(true);
    setSelectedAtomId(id);
    setStepId("elementos");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8 w-48 font-medium sm:w-64" />
          <Badge variant={status === "active" ? "success" : "muted"}>{status === "active" ? "Activo" : "Borrador"}</Badge>
          {dirty ? (
            <span className="text-xs text-[var(--muted-foreground)]">Cambios sin guardar</span>
          ) : (
            savedAt && (
              <span className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]"><Check className="size-3" /> Guardado {savedAt}</span>
            )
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
          <DeleteBlockButton id={instance.id} name={name} redirectTo="/app/widgets" />
        </div>
      </header>

      {errors.length > 0 && (
        <div className="border-b bg-amber-50 px-6 py-2 text-sm text-amber-800">
          {errors.map((er, i) => <div key={i}>• {er}</div>)}
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[440px_1fr]">
        {/* Left: guided step flow */}
        <div className="flex flex-col overflow-hidden border-r">
          <div className="shrink-0 border-b p-4">
            <Stepper steps={steps} currentIndex={currentIndex} onStepClick={goTo} />
            <label className="mt-3 flex items-center justify-between rounded-md border px-3 py-2 text-xs">
              <span className="font-medium text-[var(--muted-foreground)]">Modo avanzado</span>
              <Switch checked={advanced} onCheckedChange={toggleAdvanced} aria-label="Modo avanzado" />
            </label>
          </div>

          <div className="flex-1 overflow-auto p-5">
            {stepId === "contenido" && (
              <ContentFields fields={catalog.contentFields} config={config} variant={variant} onChange={setConfig} />
            )}
            {stepId === "diseno" && (
              <StyleControls
                theme={theme}
                variant={variant}
                variants={catalog.structuralVariants}
                contentFields={catalog.contentFields}
                onThemeChange={setTheme}
                onVariantChange={handleVariantChange}
              />
            )}
            {stepId === "elementos" && hasElements && (
              <ElementInspector
                elements={editableElements}
                elementStyles={elementStyles}
                selected={selectedAtomId}
                onSelect={setSelectedAtomId}
                onChange={setElementStyles}
              />
            )}
            {stepId === "ubicacion" && (
              <PlacementEditor
                blockId={instance.id}
                supportedPlacements={catalog.supportedPlacements}
                advanced={advanced}
              />
            )}
          </div>

          {/* Footer: step navigation */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t p-3">
            <Button variant="ghost" onClick={goPrev} disabled={isFirst}>
              <ArrowLeft className="size-4" /> Atrás
            </Button>
            {isLast ? (
              <Button onClick={save} disabled={saving || !dirty}>
                {saving && <Loader2 className="size-4 animate-spin" />} Guardar cambios
              </Button>
            ) : (
              <Button onClick={goNext}>
                Siguiente <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Right: live preview */}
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
                onSelectElement={hasElements ? selectElement : undefined}
                supportsModal={instance.definitionKey === "content-modal"}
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
        </div>
      </div>
    </div>
  );
}

function Stepper({
  steps,
  currentIndex,
  onStepClick,
}: {
  steps: StepDef[];
  currentIndex: number;
  onStepClick: (id: StepId) => void;
}) {
  const current = steps[currentIndex];
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--muted-foreground)]">
          Paso {currentIndex + 1} de {steps.length}
        </span>
        {current && <span className="text-xs text-[var(--muted-foreground)]">{current.hint}</span>}
      </div>
      <ol className="flex items-center gap-1.5">
        {steps.map((s, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <li key={s.id} className="flex flex-1 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepClick(s.id)}
                aria-current={active ? "step" : undefined}
                className="group flex min-w-0 flex-1 items-center gap-2 cursor-pointer"
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                    active && "bg-[var(--primary)] text-[var(--primary-foreground)]",
                    done && "bg-[var(--primary)]/15 text-[var(--primary)]",
                    !active && !done && "border text-[var(--muted-foreground)] group-hover:border-[var(--primary)]",
                  )}
                >
                  {done ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span
                  className={cn(
                    "truncate text-sm transition-colors",
                    active ? "font-semibold text-[var(--foreground)]" : "text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]",
                  )}
                >
                  {s.label}
                </span>
              </button>
              {i < steps.length - 1 && <span className="h-px w-3 shrink-0 bg-border" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
