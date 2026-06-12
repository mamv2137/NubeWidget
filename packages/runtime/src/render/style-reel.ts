import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";
import { isMobileViewport, openReelsViewer, type ReelSlide } from "./reels-viewer";

interface Config {
  title?: string;
  hint?: string;
  reelsOnTap?: boolean;
  slides?: ReelSlide[];
}

function mediaForSlide(slide: ReelSlide, gallery: boolean): HTMLElement | null {
  if (slide.videoUrl) {
    const v = el("video", {
      class: "nw-style-slide-media",
      attrs: { src: slide.videoUrl, playsinline: "", muted: "", loop: "", preload: "metadata" },
    });
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    return v;
  }
  if (slide.imageUrl) {
    return el("img", {
      class: "nw-style-slide-media",
      attrs: { src: slide.imageUrl, alt: slide.title ?? "", loading: "lazy" },
    });
  }
  if (gallery) {
    const ph = el("div", { class: "nw-style-slide-ph" });
    return ph;
  }
  return null;
}

function buildSlideCard(
  slide: ReelSlide,
  index: number,
  gallery: boolean,
  reelsOnTap: boolean,
  root: HTMLElement,
  slides: ReelSlide[],
  emit: BlockEmit,
): HTMLElement {
  const card = el("article", {
    class: gallery ? "nw-style-slide nw-style-slide-gallery" : "nw-style-slide nw-style-slide-card",
    attrs: { "data-index": String(index) },
  });

  const media = mediaForSlide(slide, gallery);
  if (media) card.appendChild(media);

  if (slide.title || slide.text) {
    const body = el("div", { class: "nw-style-slide-body" });
    if (slide.title) body.appendChild(el("h3", { class: "nw-style-slide-title", text: slide.title }));
    if (slide.text) body.appendChild(el("p", { class: "nw-style-slide-text", text: slide.text }));
    card.appendChild(body);
  }

  if (reelsOnTap && isMobileViewport()) {
    card.appendChild(el("span", { class: "nw-style-tap-hint", text: "Tocá para ver" }));
    card.classList.add("nw-style-slide-tappable");
  }

  card.addEventListener("click", () => {
    emit("block_clicked", { action: "slide", index });
    if (reelsOnTap && isMobileViewport()) {
      openReelsViewer(slides, index, root);
    }
  });

  return card;
}

export const renderStyleReel: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const slides = cfg.slides ?? [];
  if (!slides.length) return;

  root.classList.add("nw-style-reel-section");

  const gallery = block.structural_variant === "gallery";
  const reelsOnTap = cfg.reelsOnTap !== false;

  const section = el("section", { class: "nw-style-reel" });

  if (cfg.title || cfg.hint) {
    const header = el("header", { class: "nw-style-reel-header" });
    if (cfg.title) header.appendChild(el("h2", { class: "nw-style-reel-title", text: cfg.title }));
    if (cfg.hint) header.appendChild(el("p", { class: "nw-style-reel-hint", text: cfg.hint }));
    section.appendChild(header);
  }

  const track = el("div", {
    class: "nw-style-reel-track",
    attrs: { role: "list", "aria-label": cfg.title ?? "Carrusel" },
  });

  slides.forEach((slide, i) => {
    track.appendChild(buildSlideCard(slide, i, gallery, reelsOnTap, root, slides, emit));
  });

  section.appendChild(track);
  root.appendChild(section);
};
