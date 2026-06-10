import type { RenderableBlock } from "@nube/contracts";
import { el, icon, type BlockEmit, type RenderFn } from "./dom";

interface Benefit {
  icon?: string;
  title: string;
  text?: string;
}
interface Config {
  title?: string;
  benefits?: Benefit[];
}

export const renderTrustBenefits: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const benefits = cfg.benefits ?? [];
  const grid = block.structural_variant === "grid";

  const children: (Node | null)[] = [];
  if (cfg.title) children.push(el("strong", { class: "nw-title", text: cfg.title }));

  const items = benefits.map((b) =>
    el("div", { class: "nw-benefit" }, [
      icon(),
      el("div", {}, [
        el("div", { class: "nw-benefit-title", text: b.title }),
        b.text ? el("div", { class: "nw-muted", text: b.text }) : null,
      ]),
    ]),
  );

  const wrap = el("div", { class: grid ? "nw-grid" : "nw-stack" }, items);
  wrap.addEventListener("click", () => emit("block_clicked", { action: "benefits" }));
  children.push(wrap);

  root.append(...(children.filter(Boolean) as Node[]));
};
