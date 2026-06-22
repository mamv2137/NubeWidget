import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";

interface FaqItem {
  question: string;
  answer: string;
}

interface Config {
  title?: string;
  items?: FaqItem[];
}

export const renderProductFaq: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const items = cfg.items ?? [];
  const bordered = block.structural_variant === "bordered";

  const wrapClass = bordered ? "nw-faq nw-faq--bordered" : "nw-faq";
  const wrap = el("div", { class: wrapClass });

  if (cfg.title) {
    wrap.appendChild(el("h3", { class: "nw-faq-title", text: cfg.title }));
  }

  for (const item of items) {
    const details = document.createElement("details");
    details.className = "nw-faq-item";

    const summary = document.createElement("summary");
    summary.className = "nw-faq-question";
    summary.textContent = item.question;

    const chevron = document.createElement("span");
    chevron.className = "nw-faq-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    summary.appendChild(chevron);

    const answer = el("p", { class: "nw-faq-answer", text: item.answer });

    details.appendChild(summary);
    details.appendChild(answer);

    details.addEventListener("toggle", () => {
      if (details.open) {
        emit("block_clicked", { action: "faq_expand", question: item.question });
      }
    });

    wrap.appendChild(details);
  }

  root.appendChild(wrap);
  emit("block_viewed", {});
};
