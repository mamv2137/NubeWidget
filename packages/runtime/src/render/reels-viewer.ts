import { REELS_PORTAL_CSS } from "../css";
import { themeVarsFromElement, varsToCssText } from "../theme";

const STYLE_ID = "nw-reels-portal-styles";

export interface ReelSlide {
  imageUrl?: string;
  videoUrl?: string;
  title?: string;
  text?: string;
}

function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = REELS_PORTAL_CSS;
  document.head.appendChild(s);
}

function isMobileViewport(): boolean {
  return window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
}

function buildSlideContent(slide: ReelSlide): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "nw-reels-slide-inner";

  if (slide.videoUrl) {
    const video = document.createElement("video");
    video.className = "nw-reels-media";
    video.src = slide.videoUrl;
    video.playsInline = true;
    video.muted = true;
    video.loop = true;
    video.setAttribute("playsinline", "");
    wrap.appendChild(video);
  } else if (slide.imageUrl) {
    const img = document.createElement("img");
    img.className = "nw-reels-media";
    img.src = slide.imageUrl;
    img.alt = slide.title ?? "";
    img.loading = "eager";
    wrap.appendChild(img);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "nw-reels-placeholder";
    wrap.appendChild(placeholder);
  }

  if (slide.title || slide.text) {
    const caption = document.createElement("div");
    caption.className = "nw-reels-caption";
    if (slide.title) {
      const h = document.createElement("strong");
      h.textContent = slide.title;
      caption.appendChild(h);
    }
    if (slide.text) {
      const p = document.createElement("p");
      p.textContent = slide.text;
      caption.appendChild(p);
    }
    wrap.appendChild(caption);
  }

  return wrap;
}

function syncVideos(track: HTMLElement, activeIndex: number): void {
  track.querySelectorAll("video").forEach((v, i) => {
    if (i === activeIndex) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
  });
}

/** Full-screen vertical Reels viewer portaled to document.body. */
export function openReelsViewer(
  slides: ReelSlide[],
  startIndex: number,
  themeRoot: HTMLElement,
): () => void {
  if (!slides.length || !isMobileViewport()) return () => undefined;

  ensureStyles();

  let index = ((startIndex % slides.length) + slides.length) % slides.length;
  let startY = 0;
  let dragging = false;

  const overlay = document.createElement("div");
  overlay.className = "nw-reels-overlay";
  overlay.style.cssText = varsToCssText(themeVarsFromElement(themeRoot));

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "nw-reels-close";
  closeBtn.setAttribute("aria-label", "Cerrar");
  closeBtn.textContent = "×";

  const viewport = document.createElement("div");
  viewport.className = "nw-reels-viewport";

  const track = document.createElement("div");
  track.className = "nw-reels-track";

  for (const slide of slides) {
    const slideEl = document.createElement("div");
    slideEl.className = "nw-reels-slide";
    slideEl.appendChild(buildSlideContent(slide));
    track.appendChild(slideEl);
  }

  const progress = document.createElement("div");
  progress.className = "nw-reels-progress";
  progress.textContent = `${index + 1} / ${slides.length}`;

  viewport.appendChild(track);
  overlay.append(closeBtn, viewport, progress);
  document.body.appendChild(overlay);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  function setTransform(yOffset = 0, animate = true): void {
    track.style.transition = animate ? "transform 0.32s cubic-bezier(0.4, 0, 0.2, 1)" : "none";
    track.style.transform = `translate3d(0, calc(${-index * 100}dvh + ${yOffset}px), 0)`;
    progress.textContent = `${index + 1} / ${slides.length}`;
    syncVideos(track, index);
  }

  function go(delta: number): void {
    index = (index + delta + slides.length) % slides.length;
    setTransform(0, true);
  }

  function close(): void {
    overlay.remove();
    document.body.style.overflow = prevOverflow;
  }

  closeBtn.addEventListener("click", close);

  viewport.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch) return;
      startY = touch.clientY;
      dragging = true;
      track.style.transition = "none";
    },
    { passive: true },
  );

  viewport.addEventListener(
    "touchmove",
    (e) => {
      if (!dragging || e.touches.length !== 1) return;
      const touch = e.touches[0];
      if (!touch) return;
      const dy = touch.clientY - startY;
      setTransform(dy, false);
    },
    { passive: true },
  );

  viewport.addEventListener(
    "touchend",
    (e) => {
      if (!dragging) return;
      dragging = false;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const dy = touch.clientY - startY;
      if (dy < -48) go(1);
      else if (dy > 48) go(-1);
      else setTransform(0, true);
    },
    { passive: true },
  );

  // Swipe up/down with wheel on desktop preview testing
  viewport.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (e.deltaY > 20) go(1);
      else if (e.deltaY < -20) go(-1);
    },
    { passive: false },
  );

  requestAnimationFrame(() => setTransform(0, false));

  return close;
}

export { isMobileViewport };
