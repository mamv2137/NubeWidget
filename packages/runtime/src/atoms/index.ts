import type { ElementStyles, StyleProps } from "@nube/contracts";
import { atom, type AtomOpts } from "./atom";

/**
 * Reusable, style-driven atoms for composing widgets. Each takes a stable `atomId`, optional base
 * `style`, and the widget's `overrides` map. Widgets (3c) build their DOM from these so styling is
 * uniform and every element is individually editable.
 */

export { atom, type AtomOpts } from "./atom";
export { styleToCss, styleToHoverVars, resolveColor } from "./style-css";

type Common = { atomId: string; overrides?: ElementStyles; style?: StyleProps; class?: string };

export function nwText(opts: Common & { text: string }) {
  return atom("p", { ...opts, class: cx("nw-atom-text", opts.class) });
}

export function nwHeading(opts: Common & { text: string }) {
  return atom("strong", { ...opts, class: cx("nw-atom-heading nw-title", opts.class), style: { fontWeight: "bold", ...opts.style } });
}

export function nwButton(opts: Common & { text: string; onClick?: () => void }) {
  const node = atom("button", {
    atomId: opts.atomId,
    overrides: opts.overrides,
    text: opts.text,
    class: cx("nw-cta nw-atom-button", opts.class),
    attrs: { type: "button" },
    // CTA defaults to the brand accent unless overridden.
    style: { background: "accent", textColor: "accentText", ...opts.style },
  });
  if (opts.onClick) node.addEventListener("click", opts.onClick);
  return node;
}

export function nwImage(opts: Common & { src: string; alt?: string }) {
  return atom("img", { ...opts, class: cx("nw-atom-image", opts.class), attrs: { src: opts.src, alt: opts.alt ?? "" } });
}

export function nwStack(opts: Common, children: (Node | null)[] = []) {
  return atom("div", { ...opts, class: cx("nw-atom-stack nw-stack", opts.class) }, children);
}

export function nwBadge(opts: Common & { text: string }) {
  return atom("span", { ...opts, class: cx("nw-atom-badge nw-badge", opts.class), style: { background: "accent", textColor: "accentText", ...opts.style } });
}

export function nwDivider(opts: Pick<Common, "atomId" | "class">) {
  return atom("hr", { atomId: opts.atomId, class: cx("nw-atom-divider", opts.class) });
}

function cx(base: string, extra?: string): string {
  return extra ? `${base} ${extra}` : base;
}
