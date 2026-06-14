import type { RenderableBlock } from "@nube/contracts";
import { icon, type BlockEmit, type RenderFn } from "./dom";
import { atom } from "../atoms";

interface Benefit {
  icon?: string;
  title: string;
  text?: string;
}
interface Config {
  title?: string;
  benefits?: Benefit[];
}

/**
 * Trust & Benefits, composed from atoms. Each element has a stable atom id and applies the instance's
 * per-element overrides (`block.element_styles`). Default look is preserved via the existing CSS
 * classes; overrides (applied inline by `atom`) win over them.
 */
export const renderTrustBenefits: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const overrides = block.element_styles ?? {};
  const benefits = cfg.benefits ?? [];
  const grid = block.structural_variant === "grid";

  const children: (Node | null)[] = [];
  if (cfg.title) {
    children.push(atom("strong", { atomId: "title", class: "nw-title", text: cfg.title, overrides }));
  }

  const items = benefits.map((b, i) =>
    atom("div", { atomId: `benefit-${i}`, class: "nw-benefit", overrides }, [
      icon(),
      atom("div", { atomId: `benefit-${i}-body`, overrides }, [
        atom("div", { atomId: `benefit-${i}-title`, class: "nw-benefit-title", text: b.title, overrides }),
        b.text ? atom("div", { atomId: `benefit-${i}-text`, class: "nw-muted", text: b.text, overrides }) : null,
      ]),
    ]),
  );

  const wrap = atom("div", { atomId: "benefits", class: grid ? "nw-grid" : "nw-stack", overrides }, items);
  wrap.addEventListener("click", () => emit("block_clicked", { action: "benefits" }));
  children.push(wrap);

  root.append(...(children.filter(Boolean) as Node[]));
};
