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
const PDP_ANCHOR_PRESETS = ANCHOR_PRESETS.pdp.filter((p) => p.kind === "sdk" && p.selector);
const DRAG_BLOCK = "application/x-nw-block-id";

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
    render_mode: "inline",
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

function readDragId(e: React.DragEvent): string {
  return e.dataTransfer.getData(DRAG_BLOCK) || e.dataTransfer.getData("text/plain");
}

function writeDragId(e: React.DragEvent, id: string) {
  e.dataTransfer.setData(DRAG_BLOCK, id);
  e.dataTransfer.setData("text/plain", id);
  e.dataTransfer.effectAllowed = "move";
}

export function RuntimePreview(props: RuntimePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const dragSourceRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [canvasMode, setCanvasMode] = useState<PreviewCanvasMode>("isolated");
  const [viewport, setViewport] = useState<PreviewViewport>(375);
  const [modalPreviewOpen, setModalPreviewOpen] = useState(false);
  const [contextBlocks, setContextBlocks] = useState<ContextBlock[]>([]);
  const [enabledIds, setEnabledIds] = useState<Set<string>>(new Set());
  const [fullscreen, setFullscreen] = useState(false);
  const [orderIds, setOrderIds] = useState<string[]>([]);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [anchorDropHover, setAnchorDropHover] = useState<string | null>(null);
  const [savingAnchor, setSavingAnchor] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const loadContext = useCallback(
    (opts?: { preserveOrder?: boolean; orderOverride?: string[] }) => {
      api
        .previewContext()
        .then((r) => {
          setContextBlocks(r.blocks);
          setEnabledIds(new Set(r.blocks.map((b) => b.id)));
          if (opts?.orderOverride) {
            setOrderIds(opts.orderOverride);
          } else if (!opts?.preserveOrder) {
            setOrderIds(defaultOrderIds(r.blocks, props.instanceId));
          }
        })
        .catch(() => setContextBlocks([]));
    },
    [props.instanceId],
  );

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

  const previewLayout = fullscreen || viewport >= 768 ? "desktop" : "mobile";
  const effectiveViewport: PreviewViewport = fullscreen ? 1280 : viewport;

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
        layout: previewLayout,
        blocks: blocksPayload,
        primaryId: props.instanceId,
        modalOpen: modalPreviewOpen,
      }),
    [canvasMode, previewLayout, blocksPayload, props.instanceId, modalPreviewOpen],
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
    setOrderIds(nextOrder);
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
      loadContext({ preserveOrder: true, orderOverride: nextOrder });
      props.onPlacementsRefresh?.();
    } catch {
      loadContext();
    } finally {
      setSavingOrder(false);
    }
  }

  function handleReorderDrop(sourceId: string, targetId: string) {
    if (!sourceId || sourceId === targetId) return;
    const next = [...effectiveOrder];
    const from = next.indexOf(sourceId);
    const to = next.indexOf(targetId);
    if (from === -1 || to === -1) return;
    next.splice(from, 1);
    next.splice(to, 0, sourceId);
    void persistOrder(next);
  }

  const siblingToggles = contextBlocks.filter((b) => b.id !== props.instanceId);
  const activeAnchorPreset = anchorPresetId("pdp" as PlacementLocation, props.placementAnchor);
  const orderedVisible = effectiveOrder.filter(
    (id) => id === props.instanceId || enabledIds.has(id),
  );

  const toolbar = (
    <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-lg border bg-white p-2">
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
            variant={effectiveViewport === w ? "secondary" : "ghost"}
            className="h-7 min-w-12 px-2 text-xs tabular-nums"
            disabled={fullscreen && w !== 1280}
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
  );

  const contextPanels =
    canvasMode === "context" ? (
      <div className="space-y-3">
        <div className="rounded-lg border bg-white p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[var(--muted-foreground)]">
              Posición · clic o arrastrá el bloque a una zona
            </p>
            {savingAnchor && <Loader2 className="size-3.5 animate-spin text-[var(--muted-foreground)]" />}
          </div>

          {props.placementId && (
            <div
              draggable
              onDragStart={(e) => {
                writeDragId(e, props.instanceId);
                dragSourceRef.current = props.instanceId;
              }}
              onDragEnd={() => {
                dragSourceRef.current = null;
              }}
              className="mb-3 flex cursor-grab items-center gap-2 rounded-md border border-dashed border-[var(--primary)] bg-[var(--accent)]/40 px-2.5 py-2 text-xs active:cursor-grabbing"
            >
              <GripVertical className="size-3.5 shrink-0" />
              <span className="font-medium">Este bloque</span>
              <span className="text-[var(--muted-foreground)]">→ soltá sobre una zona</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {PDP_ANCHOR_PRESETS.map((preset) => (
              <div
                key={preset.id}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") void assignAnchor(preset.selector);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setAnchorDropHover(preset.id);
                }}
                onDragLeave={() => setAnchorDropHover(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const blockId = readDragId(e);
                  if (blockId && blockId !== props.instanceId) return;
                  void assignAnchor(preset.selector);
                  dragSourceRef.current = null;
                }}
                onClick={() => void assignAnchor(preset.selector)}
                className={cn(
                  "cursor-pointer rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors select-none",
                  activeAnchorPreset === preset.id && "border-[var(--primary)] bg-[var(--accent)]",
                  anchorDropHover === preset.id && "ring-2 ring-[var(--primary)]",
                  !props.placementId && "pointer-events-none opacity-50",
                )}
              >
                <span className="font-medium">{preset.label}</span>
              </div>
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
                Orden · arrastrá por el ícono (arriba = más cerca del ancla)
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
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      setDragOverId(id);
                    }}
                    onDragLeave={() => setDragOverId(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const sourceId = readDragId(e) || dragSourceRef.current;
                      if (!sourceId) return;
                      handleReorderDrop(sourceId, id);
                      dragSourceRef.current = null;
                      setDragOverId(null);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-md border bg-[var(--muted)]/30 px-2 py-1.5 text-xs",
                      isPrimary && "border-[var(--primary)] bg-[var(--accent)]/50",
                      dragOverId === id && "ring-2 ring-[var(--primary)]",
                    )}
                  >
                    <span
                      draggable
                      onDragStart={(e) => {
                        writeDragId(e, id);
                        dragSourceRef.current = id;
                        e.stopPropagation();
                      }}
                      onDragEnd={() => {
                        dragSourceRef.current = null;
                        setDragOverId(null);
                      }}
                      className="flex cursor-grab touch-none items-center active:cursor-grabbing"
                    >
                      <GripVertical className="size-4 shrink-0 text-[var(--muted-foreground)]" />
                    </span>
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
    ) : null;

  const iframeFrame = (
    <div
      className={cn(
        "relative flex min-h-0 flex-1 items-start justify-center overflow-auto",
        fullscreen ? "rounded-lg border bg-[var(--muted)]/50 p-4" : "mx-auto w-full",
      )}
      style={fullscreen ? undefined : { maxWidth: effectiveViewport }}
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
        className={cn(
          "rounded-lg border bg-white shadow-sm",
          fullscreen ? "h-full min-h-[560px]" : "w-full",
        )}
        style={{
          width: fullscreen ? effectiveViewport : effectiveViewport,
          maxWidth: "100%",
          height: fullscreen ? "100%" : 640,
          minHeight: fullscreen ? 560 : 480,
        }}
      />
    </div>
  );

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3",
        fullscreen && "fixed inset-0 z-50 overflow-hidden bg-[var(--background)] p-4 shadow-2xl",
      )}
    >
      {toolbar}

      {fullscreen ? (
        <div
          className={cn(
            "grid min-h-0 flex-1 gap-4 overflow-hidden",
            canvasMode === "context" ? "grid-cols-[minmax(260px,320px)_1fr]" : "grid-cols-1",
          )}
        >
          {canvasMode === "context" && (
            <aside className="min-h-0 overflow-y-auto pr-1">{contextPanels}</aside>
          )}
          {iframeFrame}
        </div>
      ) : (
        <>
          {contextPanels}
          {iframeFrame}
        </>
      )}
    </div>
  );
}
