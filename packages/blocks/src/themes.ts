import type { ThemeTokens } from "@nube/contracts";

/** Reusable base themes for presets. Fully valid ThemeTokens (Design: bounded tokens). */

export const lightTheme: ThemeTokens = {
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

export const darkTheme: ThemeTokens = {
  colors: {
    bg: "#0b1020",
    surface: "#141a2e",
    text: "#e7e9f3",
    muted: "#94a3b8",
    accent: "#7c5cff",
    accentText: "#ffffff",
    border: "#26304a",
  },
  typography: { fontFamily: "inherit", headingWeight: "bold", bodyWeight: "normal" },
  radius: "lg",
  spacing: "md",
  shadow: "md",
  animation: "slide-up",
};

export const warmTheme: ThemeTokens = {
  colors: {
    bg: "#fffaf5",
    surface: "#fff1e6",
    text: "#3b2a1f",
    muted: "#8a6d5a",
    accent: "#e2622d",
    accentText: "#ffffff",
    border: "#f0d8c5",
  },
  typography: { fontFamily: "inherit", headingWeight: "bold", bodyWeight: "normal" },
  radius: "xl",
  spacing: "lg",
  shadow: "sm",
  animation: "scale",
};
