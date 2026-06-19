import type { PartialThemeTokens, RenderableBlock, StorefrontEventType } from "@nube/contracts";
import { mergeThemeLayers } from "@nube/contracts";
import { BASE_CSS } from "./css";
import { animationCss, themeToVars, varsToCssText } from "./theme";
import { getRenderer, getWidgetCssForKey } from "./render";

export type PageEmit = (type: StorefrontEventType, blockInstanceId: string, props?: Record<string, unknown>) => void;

export const ELEMENT_NAME = "nube-smart-block";

/**
 * Isolated Web Component wrapper for one block instance. Shadow DOM keeps merchant theme
 * styles from leaking in/out. Applies theme tokens as CSS vars, calls the render template
 * keyed by definition, and emits `block_viewed` once on first visibility.
 */
class NubeSmartBlock extends HTMLElement {
  block?: RenderableBlock;
  pageEmit?: PageEmit;
  /** store-theme (brand) layer of the token cascade; merged under the widget custom theme. */
  storeTheme?: PartialThemeTokens | null;
  private rendered = false;

  connectedCallback() {
    if (this.rendered || !this.block) return;
    this.rendered = true;
    const block = this.block;

    const renderer = getRenderer(block.definition_key);
    if (!renderer) {
      console.warn(`[nubewidgets] no renderer for block "${block.definition_key}"`);
      return;
    }

    const shadow = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = BASE_CSS + getWidgetCssForKey(block.definition_key) + animationCss(block.theme.animation);
    shadow.appendChild(style);

    const root = document.createElement("div");
    root.className = "nw-root";
    // Root role tokens resolve through the cascade (store theme under the widget custom theme).
    const resolvedTheme = mergeThemeLayers({ store: this.storeTheme ?? undefined, custom: block.theme });
    root.style.cssText = varsToCssText(themeToVars(resolvedTheme));
    shadow.appendChild(root);

    const emit = (type: StorefrontEventType, props?: Record<string, unknown>) =>
      this.pageEmit?.(type, block.instance_id, props);

    try {
      renderer(root, block, emit);
    } catch (err) {
      console.warn("[nubewidgets] render failed", err);
      return;
    }

    this.observeView(emit);
  }

  private observeView(emit: (type: StorefrontEventType, props?: Record<string, unknown>) => void) {
    if (typeof IntersectionObserver === "undefined") {
      emit("block_viewed");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            emit("block_viewed");
            io.disconnect();
            break;
          }
        }
      },
      { threshold: 0.5 },
    );
    io.observe(this);
  }
}

export function defineSmartBlock(): void {
  if (typeof customElements !== "undefined" && !customElements.get(ELEMENT_NAME)) {
    customElements.define(ELEMENT_NAME, NubeSmartBlock);
  }
}

export type { NubeSmartBlock };
