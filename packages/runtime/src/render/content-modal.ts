import type { RenderableBlock } from "@nube/contracts";
import { createOverlayPortal } from "./overlay";
import { el, type BlockEmit, type RenderFn } from "./dom";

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

function appendSections(body: HTMLElement, cfg: Config): void {
  for (const s of cfg.sections ?? []) {
    if (s.heading) body.append(el("h4", { class: "nw-section-h", text: s.heading }));
    if (s.body) body.append(el("p", { class: "nw-section-b", text: s.body }));
  }
}

/**
 * Content Modal: an `overlay` widget. Renders an inline trigger at the placement; the runtime
 * overlay portal (see `createOverlayPortal`) handles the scrim + themed dialog. The variant decides
 * the body: a data table or free-form text sections. Opening emits `block_clicked` via the portal's
 * `onOpen`; `block_viewed` is emitted by the host visibility observer.
 */
export const renderContentModal: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;

  const { body } = createOverlayPortal(root, {
    triggerText: cfg.triggerText ?? "Ver más",
    modalTitle: cfg.modalTitle ?? cfg.triggerText,
    intro: cfg.intro,
    overlayOpacity: cfg.overlayOpacity,
    modalAnimation: cfg.modalAnimation,
    overrides: block.element_styles,
    onOpen: () => emit("block_clicked", { action: "open_modal" }),
  });

  if (block.structural_variant === "table") body.append(buildTable(cfg));
  else appendSections(body, cfg);
};
