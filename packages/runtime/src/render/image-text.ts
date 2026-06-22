import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";

interface Config {
  image?: string;
  imageAlt?: string;
  heading?: string;
  body?: string;
  layout?: "image_left" | "image_right";
  ctaLabel?: string;
  ctaUrl?: string;
}

export const renderImageText: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const wideImage = block.structural_variant === "wide-image";
  const imageRight = (cfg.layout ?? "image_left") === "image_right";

  const wrap = el("div", {
    class: `nw-imgtext${wideImage ? " nw-imgtext--wide" : ""}${imageRight ? " nw-imgtext--reverse" : ""}`,
  });

  // Image column
  if (cfg.image) {
    const imgCol = el("div", { class: "nw-imgtext-img-col" });
    const img = document.createElement("img");
    img.src = cfg.image;
    img.alt = cfg.imageAlt ?? "";
    img.className = "nw-imgtext-img";
    img.loading = "lazy";
    imgCol.appendChild(img);
    wrap.appendChild(imgCol);
  }

  // Text column
  const textCol = el("div", { class: "nw-imgtext-text-col" });

  if (cfg.heading) {
    textCol.appendChild(el("h3", { class: "nw-imgtext-heading", text: cfg.heading }));
  }

  if (cfg.body) {
    textCol.appendChild(el("p", { class: "nw-imgtext-body", text: cfg.body }));
  }

  if (cfg.ctaLabel && cfg.ctaUrl) {
    const cta = document.createElement("a");
    cta.href = cfg.ctaUrl;
    cta.className = "nw-btn nw-imgtext-cta";
    cta.textContent = cfg.ctaLabel;
    cta.addEventListener("click", () => {
      emit("block_clicked", { action: "cta_click", url: cfg.ctaUrl });
    });
    textCol.appendChild(cta);
  }

  wrap.appendChild(textCol);
  root.appendChild(wrap);
  emit("block_viewed", {});
};
