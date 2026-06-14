import type { ElementStyles, StyleProps } from "@nube/contracts";
import { el } from "../render/dom";
import { styleToCss } from "./style-css";

/**
 * Core atom factory. Builds an element, tags it with a stable `data-nw-atom` id, and applies the
 * resolved style: the atom's own default `style` merged with (and beaten by) the widget's per-element
 * override (`overrides[atomId]`). This is the single point where StyleProps become inline CSS, so
 * element overrides win over the `--nw-*` cascade for free.
 */
export interface AtomOpts {
  atomId: string;
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
  /** the atom's base style (its sensible default, e.g. CTA → background role "accent"). */
  style?: StyleProps;
  /** widget-wide per-element overrides map; this atom reads `overrides[atomId]`. */
  overrides?: ElementStyles;
}

export function atom<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts: AtomOpts,
  children: (Node | null)[] = [],
): HTMLElementTagNameMap[K] {
  const node = el(
    tag,
    { class: opts.class, text: opts.text, attrs: { ...opts.attrs, "data-nw-atom": opts.atomId } },
    children,
  );
  const merged: StyleProps = { ...opts.style, ...(opts.overrides?.[opts.atomId] ?? {}) };
  Object.assign(node.style, styleToCss(merged));
  return node;
}
