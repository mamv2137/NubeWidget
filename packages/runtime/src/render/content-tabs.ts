import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";

interface TabItem {
  label: string;
  content: string;
}

interface Config {
  tabs?: TabItem[];
}

export const renderContentTabs: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const tabs = cfg.tabs ?? [];
  if (tabs.length === 0) return;

  const pills = block.structural_variant === "pills";
  const uid = `nw-tabs-${Math.random().toString(36).slice(2, 8)}`;

  const wrap = el("div", { class: `nw-tabs${pills ? " nw-tabs--pills" : ""}` });

  // Tab list (navigation)
  const tabList = el("div", { class: "nw-tabs-list", attrs: { role: "tablist" } });

  // Panels
  const panels: HTMLElement[] = [];

  tabs.forEach((tab, i) => {
    const tabId = `${uid}-tab-${i}`;
    const panelId = `${uid}-panel-${i}`;
    const isFirst = i === 0;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = tabId;
    btn.className = "nw-tab-btn";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", isFirst ? "true" : "false");
    btn.setAttribute("aria-controls", panelId);
    btn.setAttribute("tabindex", isFirst ? "0" : "-1");
    btn.textContent = tab.label;

    const panel = el("div", { class: "nw-tab-panel", text: tab.content });
    panel.id = panelId;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tabId);
    if (!isFirst) panel.hidden = true;

    tabList.appendChild(btn);
    panels.push(panel);
  });

  // Activation logic (roving tabindex, keyboard-accessible)
  const btnList = tabList.querySelectorAll<HTMLButtonElement>(".nw-tab-btn");

  function activate(idx: number) {
    btnList.forEach((b, j) => {
      const active = j === idx;
      b.setAttribute("aria-selected", String(active));
      b.setAttribute("tabindex", active ? "0" : "-1");
    });
    panels.forEach((p, j) => {
      p.hidden = j !== idx;
    });
    emit("block_clicked", { action: "tab_change", tab: tabs[idx]?.label ?? "" });
  }

  btnList.forEach((btn, i) => {
    btn.addEventListener("click", () => activate(i));
    btn.addEventListener("keydown", (e: KeyboardEvent) => {
      const total = btnList.length;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = (i + 1) % total;
        (btnList[next] as HTMLButtonElement).focus();
        activate(next);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = (i - 1 + total) % total;
        (btnList[prev] as HTMLButtonElement).focus();
        activate(prev);
      } else if (e.key === "Home") {
        e.preventDefault();
        (btnList[0] as HTMLButtonElement).focus();
        activate(0);
      } else if (e.key === "End") {
        e.preventDefault();
        const last = total - 1;
        (btnList[last] as HTMLButtonElement).focus();
        activate(last);
      }
    });
  });

  wrap.appendChild(tabList);
  for (const panel of panels) wrap.appendChild(panel);

  root.appendChild(wrap);
  emit("block_viewed", {});
};
