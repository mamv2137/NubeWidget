import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";

interface Config {
  headline?: string;
  message?: string;
  ctaText?: string;
  couponCode?: string;
  trigger?: "exit_intent" | "scroll_50" | "scroll_75";
}

/**
 * Smart Nudge: stays hidden and reveals itself when the configured client-side intent trigger
 * fires (exit intent / scroll depth), at most once per session (sessionStorage). WHERE it appears
 * is owned by the placement's `render_mode` (typically `floating` for a corner toast); this widget
 * only controls visibility, not positioning. `block_viewed` is emitted by the host visibility
 * observer; the CTA emits `block_clicked` and reveals the coupon.
 */
export const renderSmartNudge: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const shadow = root.getRootNode() as ShadowRoot;
  const host = shadow.host as HTMLElement;
  const sessionKey = `nw_nudge_${block.instance_id}`;

  try {
    if (sessionStorage.getItem(sessionKey)) return; // already shown/dismissed this session
  } catch {
    /* sessionStorage unavailable — proceed without dedupe */
  }

  // Hidden until revealed. Positioning (corner/inline) comes from the host's render_mode.
  const style = document.createElement("style");
  style.textContent = ":host{display:none}:host(.nw-shown){display:block}";
  shadow.appendChild(style);

  const dismiss = el("button", { class: "nw-nudge-x", text: "×", attrs: { type: "button", "aria-label": "Cerrar" } });
  const header = el("div", { class: "nw-row nw-between" }, [
    el("strong", { class: "nw-title", text: cfg.headline ?? "Oferta especial" }),
    dismiss,
  ]);
  const cta = el("button", { class: "nw-cta", text: cfg.ctaText ?? "Ver oferta", attrs: { type: "button" } });
  const couponBox = el("div", { class: "nw-success" });
  couponBox.style.display = "none";

  root.append(header);
  if (cfg.message) root.append(el("p", { class: "nw-muted", text: cfg.message }));
  root.append(cta, couponBox);

  let shown = false;
  let onScroll: (() => void) | null = null;
  let onMouseOut: ((e: MouseEvent) => void) | null = null;

  function cleanup() {
    if (onScroll) window.removeEventListener("scroll", onScroll);
    if (onMouseOut) document.removeEventListener("mouseout", onMouseOut);
  }

  function reveal() {
    if (shown) return;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, "1");
    } catch {
      /* ignore */
    }
    shown = true;
    host.classList.add("nw-shown"); // visibility observer in the host emits block_viewed
    cleanup();
  }

  dismiss.addEventListener("click", () => {
    host.classList.remove("nw-shown");
    host.style.display = "none";
  });

  cta.addEventListener("click", () => {
    emit("block_clicked", { action: "cta" });
    if (cfg.couponCode) {
      couponBox.textContent = `Tu cupón: ${cfg.couponCode}`;
      couponBox.style.display = "block";
      cta.style.display = "none";
    }
  });

  if (cfg.trigger === "exit_intent") {
    onMouseOut = (e: MouseEvent) => {
      if (e.clientY <= 0 && !e.relatedTarget) reveal();
    };
    document.addEventListener("mouseout", onMouseOut);
  } else {
    const threshold = cfg.trigger === "scroll_75" ? 75 : 50;
    onScroll = () => {
      const doc = document.documentElement;
      const denom = doc.scrollHeight - window.innerHeight;
      const pct = denom <= 0 ? 100 : ((doc.scrollTop || window.scrollY) / denom) * 100;
      if (pct >= threshold) reveal();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
  }
};
