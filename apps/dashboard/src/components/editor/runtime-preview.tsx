"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Maximize2, Minimize2 } from "lucide-react";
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
}

interface ContextBlock {
  id: string;
  name: string;
  definitionKey: string;
  structuralVariant: string;
  theme: ThemeTokens;
  config: Record<string, unknown>;
  priority: number;
  anchor?: string | null;
}

const VIEWPORTS: { w: PreviewViewport; label: string }[] = [
  { w: 375, label: "375" },
  { w: 768, label: "768" },
  { w: 1280, label: "1280" },
];

const ISOLATED_ANCHOR = "#nw-isolated-anchor";
const PDP_ANCHOR = "#nw-pdp-product-info";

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

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  useEffect(() => {
    api
      .previewContext()
      .then((r) => {
        setContextBlocks(r.blocks);
        setEnabledIds(new Set(r.blocks.map((b) => b.id)));
      })
      .catch(() => setContextBlocks([]));
  }, []);

  const blocksPayload = useMemo(() => {
    const anchor = canvasMode === "isolated" ? ISOLATED_ANCHOR : PDP_ANCHOR;
    const primary = toRenderable(
      props.instanceId,
      props.definitionKey,
      props.variant,
      props.theme,
      props.config,
      9999,
      anchor,
    );

    if (canvasMode === "isolated") return [primary];

    const siblings = contextBlocks
      .filter((b) => b.id !== props.instanceId && enabledIds.has(b.id))
      .map((b) =>
        toRenderable(
          b.id,
          b.definitionKey,
          b.structuralVariant,
          b.theme as ThemeTokens,
          b.config as Record<string, unknown>,
          b.priority,
          b.anchor ?? PDP_ANCHOR,
        ),
      );

    return [...siblings, primary].sort((a, b) => b.priority - a.priority);
  }, [canvasMode, contextBlocks, enabledIds, props]);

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

  const siblingToggles = contextBlocks.filter((b) => b.id !== props.instanceId);
  const iframeWidth = fullscreen ? "100%" : viewport;
  const iframeHeight = fullscreen ? "calc(100vh - 140px)" : 640;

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

      {canvasMode === "context" && siblingToggles.length > 0 && (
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
