import type { ElementStyles } from "@nube/contracts";
import { MODAL_PORTAL_CSS } from "../css";
import { modalAnimationCss, themeVarsFromElement, varsToCssText } from "../theme";
import { el } from "./dom";
import { atom } from "../atoms";

/**
 * Reusable overlay portal for `render_mode: overlay` widgets. Renders a trigger button inline at
 * the placement and a scrim+dialog that, on open, is portaled to `document.body` carrying the
 * block's theme CSS vars (`--nw-*`). Generalizes the content-modal pattern so any widget can present
 * its content in a themed modal without re-implementing positioning or the theme-var inheritance.
 */

const PORTAL_STYLE_ID = "nw-modal-portal-styles";
const DEFAULT_OVERLAY_OPACITY = 50;

function ensurePortalStyles(modalAnimation?: string): void {
  const style = document.getElementById(PORTAL_STYLE_ID) ?? document.createElement("style");
  style.id = PORTAL_STYLE_ID;
  style.textContent = MODAL_PORTAL_CSS + modalAnimationCss(modalAnimation ?? "scale");
  if (!style.parentElement) document.head.appendChild(style);
}

function overlayScrim(opacity: number | undefined): string {
  const pct = Math.min(100, Math.max(0, opacity ?? DEFAULT_OVERLAY_OPACITY));
  return `rgba(0,0,0,${pct / 100})`;
}

export interface OverlayOptions {
  triggerText: string;
  modalTitle?: string;
  intro?: string;
  overlayOpacity?: number;
  modalAnimation?: string;
  /** per-element overrides for the trigger / modal title atoms. */
  overrides?: ElementStyles;
  /** called when the overlay opens (e.g. to emit block_clicked). */
  onOpen?: () => void;
}

export interface OverlayHandle {
  /** the inline trigger button (already appended to root). */
  trigger: HTMLButtonElement;
  /** content area inside the dialog — the caller appends its body here. */
  body: HTMLElement;
  open: () => void;
  close: () => void;
}

export function createOverlayPortal(root: HTMLElement, opts: OverlayOptions): OverlayHandle {
  // Overlay widgets show only a bare trigger at the placement — strip the card chrome.
  root.style.background = "transparent";
  root.style.border = "none";
  root.style.boxShadow = "none";
  root.style.padding = "0";

  const trigger = atom("button", {
    atomId: "trigger",
    class: "nw-cta",
    text: opts.triggerText,
    attrs: { type: "button" },
    overrides: opts.overrides,
  }) as HTMLButtonElement;
  root.append(trigger);

  const closeBtn = el("button", { class: "nw-nudge-x", text: "×", attrs: { type: "button", "aria-label": "Cerrar" } });
  const header = el("div", { class: "nw-row nw-between" }, [
    atom("strong", { atomId: "modalTitle", class: "nw-title", text: opts.modalTitle ?? opts.triggerText, overrides: opts.overrides }),
    closeBtn,
  ]);

  const dialog = el("div", { class: "nw-modal", attrs: { role: "dialog", "aria-modal": "true" } }, [header]);
  if (opts.intro) dialog.append(el("p", { class: "nw-muted", text: opts.intro }));
  const body = el("div", { class: "nw-modal-body" });
  dialog.append(body);

  const overlay = el("div", { class: "nw-modal-overlay" }, [dialog]);
  root.appendChild(overlay);

  let onKey: ((e: KeyboardEvent) => void) | null = null;

  function open() {
    ensurePortalStyles(opts.modalAnimation);
    overlay.style.cssText = varsToCssText({
      ...themeVarsFromElement(root),
      "--nw-overlay-scrim": overlayScrim(opts.overlayOpacity),
    });
    document.body.appendChild(overlay);
    overlay.classList.add("nw-open");
    opts.onOpen?.();
    onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
  }

  function close() {
    overlay.classList.remove("nw-open");
    overlay.style.cssText = "";
    root.appendChild(overlay); // park back inside the shadow root when closed
    if (onKey) {
      document.removeEventListener("keydown", onKey);
      onKey = null;
    }
  }

  trigger.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  return { trigger, body, open, close };
}
