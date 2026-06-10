import type { RenderableBlock, StorefrontEventType } from "@nube/contracts";

export type BlockEmit = (type: StorefrontEventType, props?: Record<string, unknown>) => void;
export type RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => void;

interface ElOpts {
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
}

/** Tiny safe element builder. User content always goes through `text` (textContent). */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts: ElOpts = {},
  children: (Node | null)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (opts.class) node.className = opts.class;
  if (opts.text != null) node.textContent = opts.text;
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, v);
  for (const c of children) if (c) node.appendChild(c);
  return node;
}

/** Static, trusted SVG icon (never user content). */
export function icon(): HTMLElement {
  const span = document.createElement("span");
  span.className = "nw-ico";
  span.innerHTML =
    '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8.5l3 3 7-7"/></svg>';
  return span;
}
