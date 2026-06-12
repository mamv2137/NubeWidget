import type { RenderableBlock } from "@nube/contracts";
import { MODAL_PORTAL_CSS } from "../css";
import { modalAnimationCss, themeVarsFromElement, varsToCssText } from "../theme";
import { el, type BlockEmit, type RenderFn } from "./dom";

const PORTAL_STYLE_ID = "nw-modal-portal-styles";

function ensurePortalStyles(modalAnimation?: string): void {
  const style = document.getElementById(PORTAL_STYLE_ID) ?? document.createElement("style");
  style.id = PORTAL_STYLE_ID;
  style.textContent = MODAL_PORTAL_CSS + modalAnimationCss(modalAnimation ?? "scale");
  if (!style.parentElement) document.head.appendChild(style);
}

interface Section {
  heading?: string;
  body?: string;
}
interface Row {
  c1?: string;
  c2?: string;
  c3?: string;
  c4?: string;
  c5?: string;
}
interface Config {
  triggerText?: string;
  modalTitle?: string;
  intro?: string;
  overlayOpacity?: number;
  modalAnimation?: string;
  sections?: Section[];
  columns?: { label?: string }[];
  rows?: Row[];
}

const DEFAULT_OVERLAY_OPACITY = 50;

function overlayScrim(opacity: number | undefined): string {
  const pct = Math.min(100, Math.max(0, opacity ?? DEFAULT_OVERLAY_OPACITY));
  return `rgba(0,0,0,${pct / 100})`;
}

function applyPortalTheme(overlay: HTMLElement, root: HTMLElement, opacity: number | undefined): void {
  overlay.style.cssText = varsToCssText({
    ...themeVarsFromElement(root),
    "--nw-overlay-scrim": overlayScrim(opacity),
  });
}

const CELL_KEYS = ["c1", "c2", "c3", "c4", "c5"] as const;

function buildTable(cfg: Config): HTMLElement {
  const cols = (cfg.columns ?? []).map((c) => c.label ?? "");
  const colCount = Math.max(cols.length, 1);
  const table = el("table", { class: "nw-table" });

  if (cols.length) {
    const tr = el("tr");
    for (const label of cols) tr.append(el("th", { text: label }));
    table.append(el("thead", {}, [tr]));
  }

  const tbody = el("tbody");
  for (const r of cfg.rows ?? []) {
    const tr = el("tr");
    for (let i = 0; i < colCount && i < CELL_KEYS.length; i++) {
      tr.append(el("td", { text: r[CELL_KEYS[i]!] ?? "" }));
    }
    tbody.append(tr);
  }
  table.append(tbody);
  return table;
}

function buildSections(cfg: Config): HTMLElement {
  const wrap = el("div", { class: "nw-modal-body" });
  for (const s of cfg.sections ?? []) {
    if (s.heading) wrap.append(el("h4", { class: "nw-section-h", text: s.heading }));
    if (s.body) wrap.append(el("p", { class: "nw-section-b", text: s.body }));
  }
  return wrap;
}

/**
 * Content Modal: renders only a trigger button at the placement (the host card chrome is
 * stripped so just the button shows). Clicking it opens a fixed full-screen overlay whose
 * content depends on the structural variant ("table" or "rich"). `block_viewed` is emitted
 * by the host visibility observer; opening emits `block_clicked`.
 */
export const renderContentModal: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const shadow = root.getRootNode() as ShadowRoot;
  const modalAnimStyle = document.createElement("style");
  modalAnimStyle.textContent = modalAnimationCss(cfg.modalAnimation ?? "scale");
  shadow.appendChild(modalAnimStyle);

  // The placement should show a bare button, not a bordered card — neutralize the root chrome.
  root.style.background = "transparent";
  root.style.border = "none";
  root.style.boxShadow = "none";
  root.style.padding = "0";

  const trigger = el("button", {
    class: "nw-cta",
    text: cfg.triggerText ?? "Ver más",
    attrs: { type: "button" },
  });
  root.append(trigger);

  const closeBtn = el("button", { class: "nw-nudge-x", text: "×", attrs: { type: "button", "aria-label": "Cerrar" } });
  const header = el("div", { class: "nw-row nw-between" }, [
    el("strong", { class: "nw-title", text: cfg.modalTitle ?? cfg.triggerText ?? "" }),
    closeBtn,
  ]);

  const dialog = el("div", { class: "nw-modal", attrs: { role: "dialog", "aria-modal": "true" } }, [header]);
  if (cfg.intro) dialog.append(el("p", { class: "nw-muted", text: cfg.intro }));
  dialog.append(block.structural_variant === "table" ? buildTable(cfg) : buildSections(cfg));

  const overlay = el("div", { class: "nw-modal-overlay" }, [dialog]);
  root.appendChild(overlay);

  let onKey: ((e: KeyboardEvent) => void) | null = null;

  function open() {
    ensurePortalStyles(cfg.modalAnimation);
    applyPortalTheme(overlay, root, cfg.overlayOpacity);
    document.body.appendChild(overlay);
    overlay.classList.add("nw-open");
    emit("block_clicked", { action: "open_modal" });
    onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
  }
  function close() {
    overlay.classList.remove("nw-open");
    overlay.style.cssText = "";
    root.appendChild(overlay);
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
};
