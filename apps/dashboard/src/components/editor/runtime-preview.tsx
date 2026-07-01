"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Maximize2, Minimize2, Smartphone, Tablet, Monitor } from "lucide-react";
import type { ElementStyles, RenderableBlock, ThemeTokens } from "@nube/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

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
  /** show the "modal abierto" toggle only for widgets that actually render a modal. */
  supportsModal?: boolean;
}

const VIEWPORTS: { w: PreviewViewport; label: string; Icon: typeof Smartphone }[] = [
  { w: 375, label: "Celular", Icon: Smartphone },
  { w: 768, label: "Tablet", Icon: Tablet },
  { w: 1280, label: "Escritorio", Icon: Monitor },
];

const ISOLATED_ANCHOR = "#nw-isolated-anchor";

function toRenderable(
  id: string,
  definitionKey: string,
  variant: string,
  theme: ThemeTokens,
  config: Record<string, unknown>,
  elementStyles?: ElementStyles,
): RenderableBlock {
  return {
    instance_id: id,
    definition_key: definitionKey,
    structural_variant: variant,
    theme,
    config,
    priority: 10,
    render_mode: "inline",
    anchor: ISOLATED_ANCHOR,
    ...(elementStyles && Object.keys(elementStyles).length ? { element_styles: elementStyles } : {}),
  };
}

export function RuntimePreview(props: RuntimePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [viewport, setViewport] = useState<PreviewViewport>(375);
  const [modalPreviewOpen, setModalPreviewOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const previewLayout = fullscreen || viewport >= 768 ? "desktop" : "mobile";
  const effectiveViewport: PreviewViewport = fullscreen ? 1280 : viewport;

  const blocksPayload = useMemo<RenderableBlock[]>(
    () => [
      toRenderable(
        props.instanceId,
        props.definitionKey,
        props.variant,
        props.theme,
        props.config,
        props.elementStyles,
      ),
    ],
    [props.instanceId, props.definitionKey, props.variant, props.theme, props.config, props.elementStyles],
  );

  const messagePayload = useMemo(
    () =>
      JSON.stringify({
        mode: "isolated",
        layout: previewLayout,
        blocks: blocksPayload,
        primaryId: props.instanceId,
        modalOpen: props.supportsModal ? modalPreviewOpen : false,
        selectedAtomId: props.selectedAtomId ?? null,
      }),
    [previewLayout, blocksPayload, props.instanceId, props.supportsModal, modalPreviewOpen, props.selectedAtomId],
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

  const toolbar = (
    <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-lg border bg-white p-2">
      <div className="flex rounded-md border p-0.5">
        {VIEWPORTS.map(({ w, label, Icon }) => (
          <Button
            key={w}
            type="button"
            size="sm"
            variant={effectiveViewport === w ? "secondary" : "ghost"}
            className="h-7 gap-1.5 px-2.5 text-xs"
            disabled={fullscreen && w !== 1280}
            onClick={() => setViewport(w)}
            title={label}
            aria-label={label}
          >
            <Icon className="size-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </Button>
        ))}
      </div>

      {props.supportsModal && (
        <div className="flex items-center gap-2 border-l pl-2">
          <Switch id="modal-open" checked={modalPreviewOpen} onCheckedChange={setModalPreviewOpen} />
          <Label htmlFor="modal-open" className="cursor-pointer text-xs">
            Ver modal abierto
          </Label>
        </div>
      )}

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
          width: effectiveViewport,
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
      {iframeFrame}
    </div>
  );
}
