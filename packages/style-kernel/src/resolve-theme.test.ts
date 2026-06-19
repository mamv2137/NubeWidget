import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ElementStyles, ThemeTokens } from "@nube/contracts";
import { resolveTheme } from "./resolve-theme";
import { resolveElementStyle } from "./resolve-element";
import { resolveElementHoverStyle, sdkStyleWithHover } from "./resolve-hover";
import { styleToCss, styleToHoverVars } from "./storefront/style-css";
import { themeToVars } from "./storefront/theme-vars";
import { sdkEntranceStyle } from "./animation";

const theme: ThemeTokens = {
  colors: {
    bg: "#ffffff",
    surface: "#f8fafc",
    text: "#0f172a",
    muted: "#64748b",
    accent: "#2563eb",
    accentText: "#ffffff",
    border: "#e2e8f0",
  },
  typography: { fontFamily: "inherit", headingWeight: "bold", bodyWeight: "normal" },
  radius: "md",
  spacing: "md",
  shadow: "sm",
  animation: "fade",
};

describe("resolveTheme", () => {
  it("maps theme tokens to concrete values", () => {
    const t = resolveTheme(theme);
    assert.equal(t.accent, "#2563eb");
    assert.equal(t.radius, 8);
    assert.equal(t.shadow, "0 1px 2px rgba(0,0,0,.08)");
  });
});

describe("resolveElementStyle", () => {
  it("layer 4 wins over base for SDK", () => {
    const overrides: ElementStyles = {
      cta: { background: "#ff0000", textColor: "accentText" },
    };
    const th = resolveTheme(theme);
    const style = resolveElementStyle("cta", overrides, { backgroundColor: th.accent }, th);
    assert.equal(style.backgroundColor, "#ff0000");
    assert.equal(style.color, "#ffffff");
  });
});

describe("hover", () => {
  it("storefront hover vars use role refs", () => {
    const vars = styleToHoverVars({ hover: { background: "accent", textColor: "accentText" } });
    assert.equal(vars["--nw-hover-bg"], "var(--nw-accent)");
    assert.equal(vars["--nw-hover-color"], "var(--nw-accent-text)");
    assert.equal(vars["--nw-hover-filter"], "none");
  });

  it("SDK hover resolves concrete colors", () => {
    const th = resolveTheme(theme);
    const hover = resolveElementHoverStyle("cta", { cta: { hover: { background: "muted" } } }, th);
    assert.equal(hover.backgroundColor, "#64748b");
  });

  it("sdkStyleWithHover adds pseudo block", () => {
    const out = sdkStyleWithHover({ color: "#fff" }, { backgroundColor: "#000", color: "#fff" });
    assert.equal(out["--nw-hover-bg"], "#000");
    assert.deepEqual(out["&:hover"], { backgroundColor: "#000", color: "#fff" });
  });
});

describe("storefront adapters", () => {
  it("themeToVars emits --nw-* keys", () => {
    const vars = themeToVars(theme);
    assert.equal(vars["--nw-accent"], "#2563eb");
    assert.equal(vars["--nw-radius"], "8px");
  });

  it("styleToCss resolves role refs to vars", () => {
    const css = styleToCss({ textColor: "accent", background: "surface" });
    assert.equal(css.color, "var(--nw-accent)");
    assert.equal(css.background, "var(--nw-surface)");
  });
});

describe("sdkEntranceStyle", () => {
  it("returns transition for fade", () => {
    const s = sdkEntranceStyle("fade");
    assert.ok(s.transition?.includes("opacity"));
  });

  it("returns empty for none", () => {
    assert.deepEqual(sdkEntranceStyle("none"), {});
  });
});
