"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, Loader2, Maximize2, Minimize2 } from "lucide-react";
import { ANCHOR_PRESETS, anchorPresetId, anchorPresetLabel, type PlacementLocation } from "@nube/contracts";
import type { RenderableBlock, ThemeTokens } from "@nube/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { api } from "@/lib/client";

export type PreviewCanvasMode = "isolated" | "context";
export type PreviewViewport = 375 | 768 | 1280;

export interface RuntimePreviewProps {
  instanceId: string;
  definitionKey: string;
  variant: string;
  theme: ThemeTokens;
  config: Record<string, unknown>;
  placementAnchor?: string | null;
  placementId?: string | null;
  placementPriority?: number;
  onPlacementAnchorChange?: (anchor: string | null) => void | Promise<void>;
  onPlacementsRefresh?: () => void;
}

interface ContextBlock {
  id: string;
  name: string;
  definitionKey: string;
  structuralVariant: string;
  theme: ThemeTokens;
  config: Record<string, unknown>;
  placementId: string;
  priority: number;
  anchor?: string | null;
}

const VIEWPORTS: { w: PreviewViewport; label: string }[] = [
  { w: 375, label: "375" },
  { w: 768, label: "768" },
  { w: 1280, label: "1280" },
];

const ISOLATED_ANCHOR = "#nw-isolated-anchor";
const PDP_ANCHOR_PRESETS = ANCHOR_PRESETS.pdp.filter((p) => p.id !== "auto" && p.selector);

function toRenderable(
  id: string,
  definitionKey: string,
  variant: string,
  theme: ThemeTokens,
  config: Record<string, unknown>,
  priority: number,
  anchor?: string | null,
): RenderableBlock {
  return {
    instance_id: id,
    definition_key: definitionKey,
    structural_variant: variant,
    theme,
    config,
    priority,
    ...(anchor ? { anchor } : {}),
  };
}

function priorityFromOrder(id: string, orderIds: string[]): number {
  const idx = orderIds.indexOf(id);
  if (idx === -1) return 0;
  return (orderIds.length - idx) * 10;
}

function defaultOrderIds(blocks: ContextBlock[], primaryId: string): string[] {
  const all = [...blocks];
  if (!all.some((b) => b.id === primaryId)) {
    all.push({
      id: primaryId,
      name: "Este bloque",
      definitionKey: "",
      structuralVariant: "",
      theme: {} as ThemeTokens,
      config: {},
      placementId: "",
      priority: 0,
    });
  }
  return all.sort((a, b) => b.priority - a.priority).map((b) => b.id);
}

export function RuntimePreview(props: RuntimePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [canvasMode, setCanvasMode] = useState<PreviewCanvasMode>("isolated");
  const [viewport, setViewport] = useState<PreviewViewport>(1280);
  const [modalPreviewOpen, setModalPreviewOpen] = useState(false);
  const [contextBlocks, setContextBlocks] = useState<ContextBlock[]>([]);
  const [enabledIds, setEnabledIds] = useState<Set<string>>(new Set());
  const [fullscreen, setFullscreen] = useState(false);
  const [orderIds, setOrderIds] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [anchorDropHover, setAnchorDropHover] = useState<string | null>(null);
  const [savingAnchor, setSavingAnchor] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const loadContext = useCallback(() => {
    api
      .previewContext()
      .then((r) => {
        setContextBlocks(r.blocks);
        setEnabledIds(new Set(r.blocks.map((b) => b.id)));
        setOrderIds(defaultOrderIds(r.blocks, props.instanceId));
      })
      .catch(() => setContextBlocks([]));
  }, [props.instanceId]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const blockById = useMemo(() => {
    const map = new Map<string, ContextBlock>();
    for (const b of contextBlocks) map.set(b.id, b);
    return map;
  }, [contextBlocks]);

  const effectiveOrder = orderIds.length ? orderIds : defaultOrderIds(contextBlocks, props.instanceId);

  const blocksPayload = useMemo(() => {
    const primaryAnchor =
      canvasMode === "isolated" ? ISOLATED_ANCHOR : props.placementAnchor || undefined;

    const primary = toRenderable(
      props.instanceId,
      props.definitionKey,
      props.variant,
      props.theme,
      props.config,
      priorityFromOrder(props.instanceId, effectiveOrder),
      primaryAnchor,
    );

    if (canvasMode === "isolated") return [primary];

    const visibleIds = new Set([
      props.instanceId,
      ...contextBlocks.filter((b) => b.id !== props.instanceId && enabledIds.has(b.id)).map((b) => b.id),
    ]);

    const blocks: RenderableBlock[] = [];
    for (const id of effectiveOrder) {
      if (!visibleIds.has(id)) continue;
      if (id === props.instanceId) {
        blocks.push(primary);
        continue;
      }
      const b = blockById.get(id);
      if (!b) continue;
      blocks.push(
        toRenderable(
          b.id,
          b.definitionKey,
          b.structuralVariant,
          b.theme,
          b.config as Record<string, unknown>,
          priorityFromOrder(b.id, effectiveOrder),
          b.anchor || undefined,
        ),
      );
    }

    // Include any visible block missing from order (e.g. newly enabled sibling)
    for (const id of visibleIds) {
      if (blocks.some((b) => b.instance_id === id)) continue;
      if (id === props.instanceId) {
        blocks.push(primary);
        continue;
      }
      const b = blockById.get(id);
      if (!b) continue;
      blocks.push(
        toRenderable(
          b.id,
          b.definitionKey,
          b.structuralVariant,
          b.theme,
          b.config as Record<string, unknown>,
          priorityFromOrder(b.id, effectiveOrder),
          b.anchor || undefined,
        ),
      );
    }

    return blocks;
  }, [canvasMode, contextBlocks, enabledIds, props, effectiveOrder, blockById]);

  const messagePayload = useMemo(
    () =>
      JSON.stringify({
        mode: canvasMode,
        blocks: blocksPayload,
        primaryId: props.instanceId,
        modalOpen: modalPreviewOpen,
      }),
    [canvasMode, blocksPayload, props.instanceId, modalPreviewOpen],
  );

  const postToIframe = useCallback((message: unknown) => {
    iframeRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  const postUpdate = useCallback(() => {
    if (!readyRef.current) return;
    postToIframe({ type: "nw-preview-update", ...JSON.parse(messagePayload) });
  }, [messagePayload, postToIframe]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "nw-preview-ready") {
        readyRef.current = true;
        setLoading(false);
        postUpdate();
      } else if (e.data?.type === "nw-preview-mounted") {
        readyRef.current = true;
        setLoading(false);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postUpdate]);

  useEffect(() => {
    const timer = window.setTimeout(() => postToIframe({ type: "nw-preview-ping" }), 0);
    return () => window.clearTimeout(timer);
  }, [postToIframe]);

  useEffect(() => {
    if (!readyRef.current) return;
    const timer = window.setTimeout(postUpdate, 180);
    return () => window.clearTimeout(timer);
  }, [messagePayload, postUpdate]);

  async function assignAnchor(selector: string | null) {
    if (!props.placementId) return;
    setSavingAnchor(true);
    try {
      await api.updatePlacement(props.placementId, { anchor: selector });
      props.onPlacementAnchorChange?.(selector);
      props.onPlacementsRefresh?.();
    } finally {
      setSavingAnchor(false);
      setAnchorDropHover(null);
    }
  }

  async function persistOrder(nextOrder: string[]) {
    setSavingOrder(true);
    try {
      const updates: Promise<unknown>[] = [];
      nextOrder.forEach((id, idx) => {
        const priority = (nextOrder.length - idx) * 10;
        const placementId =
          id === props.instanceId ? props.placementId : blockById.get(id)?.placementId;
        if (placementId) {
          updates.push(api.updatePlacement(placementId, { priority }));
        }
      });
      await Promise.all(updates);
      setOrderIds(nextOrder);
      loadContext();
      props.onPlacementsRefresh?.();
    } finally {
      setSavingOrder(false);
    }
  }

  function handleReorderDrop(targetId: string) {
    if (!draggingId || draggingId === targetId) return;
    const next = [...effectiveOrder];
    const from = next.indexOf(draggingId);
    const to = next.indexOf(targetId);
    if (from === -1 || to === -1) return;
    next.splice(from, 1);
    next.splice(to, 0, draggingId);
    void persistOrder(next);
    setDraggingId(null);
    setDragOverId(null);
  }

  const siblingToggles = contextBlocks.filter((b) => b.id !== props.instanceId);
  const iframeWidth = fullscreen ? "100%" : viewport;
  const iframeHeight = fullscreen ? "calc(100vh - 140px)" : 640;
  const activeAnchorPreset = anchorPresetId("pdp" as PlacementLocation, props.placementAnchor);

  const orderedVisible = effectiveOrder.filter(
    (id) => id === props.instanceId || enabledIds.has(id),
  );

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3",
        fullscreen && "fixed inset-0 z-50 overflow-auto bg-[var(--background)] p-4 shadow-2xl",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-white p-2">
        <div className="flex rounded-md border p-0.5">
          <Button
            type="button"
            size="sm"
            variant={canvasMode === "isolated" ? "secondary" : "ghost"}
            className="h-7 text-xs"
            onClick={() => setCanvasMode("isolated")}
          >
            Aislado
          </Button>
          <Button
            type="button"
            size="sm"
            variant={canvasMode === "context" ? "secondary" : "ghost"}
            className="h-7 text-xs"
            onClick={() => setCanvasMode("context")}
          >
            Contexto PDP
          </Button>
        </div>

        <div className="flex rounded-md border p-0.5">
          {VIEWPORTS.map(({ w, label }) => (
            <Button
              key={w}
              type="button"
              size="sm"
              variant={viewport === w ? "secondary" : "ghost"}
              className="h-7 min-w-[3rem] px-2 text-xs tabular-nums"
              onClick={() => setViewport(w)}
            >
              {label}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2 border-l pl-2">
          <Switch id="modal-open" checked={modalPreviewOpen} onCheckedChange={setModalPreviewOpen} />
          <Label htmlFor="modal-open" className="cursor-pointer text-xs">
            Modal abierto
          </Label>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="ml-auto h-7 gap-1.5 text-xs"
          onClick={() => setFullscreen((f) => !f)}
        >
          {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          {fullscreen ? "Salir" : "Pantalla completa"}
        </Button>
      </div>

      {canvasMode === "context" && (
        <div className="space-y-3">
          <div className="rounded-lg border bg-white p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--muted-foreground)]">
                Posición del bloque · arrastrá a una zona o hacé clic
              </p>
              {savingAnchor && <Loader2 className="size-3.5 animate-spin text-[var(--muted-foreground)]" />}
            </div>
            <div className="flex flex-wrap gap-2">
              {PDP_ANCHOR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setAnchorDropHover(preset.id);
                  }}
                  onDragLeave={() => setAnchorDropHover(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    const blockId = e.dataTransfer.getData("text/nw-block");
                    if (blockId && blockId !== props.instanceId) return;
                    void assignAnchor(preset.selector);
                  }}
                  onClick={() => void assignAnchor(preset.selector)}
                  disabled={!props.placementId}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors",
                    activeAnchorPreset === preset.id && "border-[var(--primary)] bg-[var(--accent)]",
                    anchorDropHover === preset.id && "ring-2 ring-[var(--primary)]",
                    !props.placementId && "cursor-not-allowed opacity-50",
                  )}
                >
                  <span className="font-medium">{preset.label}</span>
                </button>
              ))}
            </div>
            {!props.placementId && (
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                Agregá una ubicación PDP en la pestaña Ubicación para cambiar la posición acá.
              </p>
            )}
            {props.placementId && (
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                Actual: {anchorPresetLabel("pdp", props.placementAnchor)}
              </p>
            )}
          </div>

          {orderedVisible.length > 1 && (
            <div className="rounded-lg border bg-white p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Orden de bloques · arrastrá para reordenar (mayor arriba = más cerca del ancla)
                </p>
                {savingOrder && <Loader2 className="size-3.5 animate-spin text-[var(--muted-foreground)]" />}
              </div>
              <ul className="space-y-1">
                {orderedVisible.map((id) => {
                  const isPrimary = id === props.instanceId;
                  const block = isPrimary ? null : blockById.get(id);
                  const label = isPrimary ? "Este bloque" : (block?.name ?? id);
                  return (
                    <li
                      key={id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(id);
                        e.dataTransfer.setData("text/nw-block", id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverId(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverId(id);
                      }}
                      onDragLeave={() => setDragOverId(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggingId) handleReorderDrop(id);
                      }}
                      className={cn(
                        "flex cursor-grab items-center gap-2 rounded-md border bg-[var(--muted)]/30 px-2 py-1.5 text-xs active:cursor-grabbing",
                        isPrimary && "border-[var(--primary)] bg-[var(--accent)]/50",
                        dragOverId === id && draggingId !== id && "ring-2 ring-[var(--primary)]",
                        draggingId === id && "opacity-50",
                      )}
                    >
                      <GripVertical className="size-3.5 shrink-0 text-[var(--muted-foreground)]" />
                      <span className="truncate">{label}</span>
                      {isPrimary && (
                        <span className="ml-auto shrink-0 text-[10px] text-[var(--muted-foreground)]">editando</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {siblingToggles.length > 0 && (
            <div className="rounded-lg border bg-white p-3">
              <p className="mb-2 text-xs font-medium text-[var(--muted-foreground)]">Otros bloques PDP activos</p>
              <div className="flex flex-wrap gap-2">
                {siblingToggles.map((b) => (
                  <label
                    key={b.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs",
                      enabledIds.has(b.id) && "border-[var(--primary)] bg-[var(--accent)]",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-3.5 accent-[var(--primary)]"
                      checked={enabledIds.has(b.id)}
                      onChange={(e) => {
                        setEnabledIds((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(b.id);
                          else next.delete(b.id);
                          return next;
                        });
                      }}
                    />
                    {b.name}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div
        className={cn("relative mx-auto w-full overflow-x-auto", fullscreen && "max-w-none flex-1")}
        style={{ maxWidth: fullscreen ? undefined : viewport }}
      >
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/80">
            <Loader2 className="size-6 animate-spin text-[var(--muted-foreground)]" />
          </div>
        )}
        <iframe
          ref={iframeRef}
          src="/preview/frame.html"
          title="Vista previa interactiva"
          className="w-full rounded-lg border bg-white shadow-sm"
          style={{
            width: iframeWidth,
            maxWidth: "100%",
            height: iframeHeight,
            minHeight: fullscreen ? 480 : 480,
          }}
        />
      </div>
    </div>
  );
}
