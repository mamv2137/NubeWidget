"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { RenderableBlock, ThemeTokens } from "@nube/contracts";

export interface RuntimePreviewProps {
  instanceId: string;
  definitionKey: string;
  variant: string;
  theme: ThemeTokens;
  config: Record<string, unknown>;
  device: "desktop" | "mobile";
  anchor?: string | null;
}

function toRenderableBlock(props: RuntimePreviewProps): RenderableBlock {
  return {
    instance_id: props.instanceId,
    definition_key: props.definitionKey,
    structural_variant: props.variant,
    theme: props.theme,
    config: props.config,
    priority: 0,
    ...(props.anchor ? { anchor: props.anchor } : {}),
  };
}

/**
 * Live storefront preview: mounts the real runtime Web Component inside an iframe with a
 * generic fake PDP. Keeps modal portals contained and matches production rendering.
 */
export function RuntimePreview(props: RuntimePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const readyRef = useRef(false);
  const [loading, setLoading] = useState(true);

  const payload = useMemo(
    () => JSON.stringify(toRenderableBlock(props)),
    [props.instanceId, props.definitionKey, props.variant, props.theme, props.config, props.anchor],
  );

  const postToIframe = useCallback((message: unknown) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(message, window.location.origin);
  }, []);

  const postUpdate = useCallback(() => {
    if (!readyRef.current) return;
    const block = JSON.parse(payload) as RenderableBlock;
    postToIframe({ type: "nw-preview-update", block });
  }, [payload, postToIframe]);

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

  // Ping iframe after mount in case the ready message fired before the listener attached.
  useEffect(() => {
    const timer = window.setTimeout(() => postToIframe({ type: "nw-preview-ping" }), 0);
    return () => window.clearTimeout(timer);
  }, [postToIframe]);

  useEffect(() => {
    if (!readyRef.current) return;
    const timer = window.setTimeout(postUpdate, 180);
    return () => window.clearTimeout(timer);
  }, [payload, postUpdate]);

  const maxWidth = props.device === "mobile" ? 360 : 720;

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth }}>
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/80">
          <Loader2 className="size-6 animate-spin text-[var(--muted-foreground)]" />
        </div>
      )}
      <iframe
        ref={iframeRef}
        src="/preview/pdp-frame.html"
        title="Vista previa interactiva"
        className="w-full rounded-lg border bg-white shadow-sm"
        style={{ height: 640, minHeight: 480 }}
      />
    </div>
  );
}
