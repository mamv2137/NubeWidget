"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Maximize2, Minimize2 } from "lucide-react";
import type { ElementStyles, RenderableBlock, ThemeTokens } from "@nube/contracts";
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
  elementStyles?: ElementStyles;
  selectedAtomId?: string | null;
  /** called when an atom is clicked in the preview (element inspector selection). */
  onSelectElement?: (atomId: string) => void;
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

function toRenderable(
  id: string,
  definitionKey: string,
  variant: string,
  theme: ThemeTokens,
  config: Record<string, unknown>,
  priority: number,
  anchor?: string | null,
  elementStyles?: ElementStyles,
): RenderableBlock {
  return {
    instance_id: id,
    definition_key: definitionKey,
    structural_variant: variant,
    theme,
    config,
    priority,
    render_mode: "inline",
    ...(elementStyles && Object.keys(elementStyles).length ? { element_styles: elementStyles } : {}),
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
  const [viewport, setViewport] = useState<PreviewViewport>(375);
  const [modalPreviewOpen, setModalPreviewOpen] = useState(false);
  const [contextBlocks, setContextBlocks] = useState<ContextBlock[]>([]);
  const [enabledIds, setEnabledIds] = useState<Set<string>>(new Set());
  const [fullscreen, setFullscreen] = useState(false);
  const [orderIds, setOrderIds] = useState<string[]>([]);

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
      props.elementStyles,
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
        selectedAtomId: props.selectedAtomId ?? null,
      }),
    [canvasMode, previewLayout, blocksPayload, props.instanceId, modalPreviewOpen, props.selectedAtomId],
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
      } else if (e.data?.type === "nw-atom-selected" && typeof e.data.atomId === "string") {
        props.onSelectElement?.(e.data.atomId);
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

  const siblingToggles = contextBlocks.filter((b) => b.id !== props.instanceId);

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
