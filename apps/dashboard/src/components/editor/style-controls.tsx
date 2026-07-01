"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown, Settings2 } from "lucide-react";
import type { ThemeTokens } from "@nube/contracts";
import type { ContentField, StructuralVariant } from "@nube/blocks";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ENUMS = {
  fontFamily: ["inherit", "sans", "serif", "mono"],
  weight: ["normal", "medium", "semibold", "bold"],
  radius: ["none", "sm", "md", "lg", "xl", "full"],
  spacing: ["xs", "sm", "md", "lg", "xl"],
  shadow: ["none", "sm", "md", "lg"],
  animation: ["none", "fade", "slide-up", "scale"],
} as const;

export function StyleControls({
  theme,
  variant,
  variants,
  contentFields,
  onThemeChange,
  onVariantChange,
}: {
  theme: ThemeTokens;
  variant: string;
  variants: StructuralVariant[];
  contentFields?: ContentField[];
  onThemeChange: (t: ThemeTokens) => void;
  onVariantChange: (v: string) => void;
}) {
  function setColor(key: keyof ThemeTokens["colors"], value: string) {
    onThemeChange({ ...theme, colors: { ...theme.colors, [key]: value } });
  }
  function setTypo(key: keyof ThemeTokens["typography"], value: string) {
    onThemeChange({ ...theme, typography: { ...theme.typography, [key]: value } as ThemeTokens["typography"] });
  }
  function setToken<K extends keyof ThemeTokens>(key: K, value: ThemeTokens[K]) {
    onThemeChange({ ...theme, [key]: value });
  }

  const [showAdvanced, setShowAdvanced] = useState(false);

  const textContrast = contrastRatio(theme.colors.text, theme.colors.bg);
  const ctaContrast = contrastRatio(theme.colors.accentText ?? "#ffffff", theme.colors.accent);

  const variantContentHints = (contentFields ?? [])
    .filter((f) => f.variants?.includes(variant))
    .map((f) => f.label);

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <Label>Variante</Label>
        <div className="flex gap-2">
          {variants.map((v) => (
            <button
              key={v.value}
              onClick={() => onVariantChange(v.value)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm transition-colors cursor-pointer",
                variant === v.value
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "hover:bg-[var(--accent)]",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
        {variantContentHints.length > 0 && (
          <div className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Configurá <strong>{variantContentHints.join(", ")}</strong> en la pestaña{" "}
              <strong>Contenido</strong>.
            </span>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <Label>Colores</Label>
        <ColorRow label="Fondo" value={theme.colors.bg} onChange={(v) => setColor("bg", v)} />
        <ColorRow label="Texto" value={theme.colors.text} onChange={(v) => setColor("text", v)} />
        <ColorRow label="Acento" value={theme.colors.accent} onChange={(v) => setColor("accent", v)} />
        <ColorRow label="Texto sobre acento" value={theme.colors.accentText ?? "#ffffff"} onChange={(v) => setColor("accentText", v)} />
        <ContrastHint label="Texto / Fondo" ratio={textContrast} />
        <ContrastHint label="Botón (texto / acento)" ratio={ctaContrast} />
      </section>

      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          aria-expanded={showAdvanced}
          className="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--foreground)] cursor-pointer"
        >
          <Settings2 className="size-4" />
          Ajustes avanzados
          <ChevronDown className={cn("ml-auto size-4 transition-transform", showAdvanced && "rotate-180")} />
        </button>
        {showAdvanced && (
          <div className="grid grid-cols-2 gap-3 rounded-md border border-dashed p-3">
            <EnumSelect label="Tipografía" value={theme.typography.fontFamily} options={ENUMS.fontFamily} onChange={(v) => setTypo("fontFamily", v)} />
            <EnumSelect label="Peso títulos" value={theme.typography.headingWeight} options={ENUMS.weight} onChange={(v) => setTypo("headingWeight", v)} />
            <EnumSelect label="Bordes (radius)" value={theme.radius} options={ENUMS.radius} onChange={(v) => setToken("radius", v as ThemeTokens["radius"])} />
            <EnumSelect label="Espaciado" value={theme.spacing} options={ENUMS.spacing} onChange={(v) => setToken("spacing", v as ThemeTokens["spacing"])} />
            <EnumSelect label="Sombra" value={theme.shadow} options={ENUMS.shadow} onChange={(v) => setToken("shadow", v as ThemeTokens["shadow"])} />
            <EnumSelect label="Animación" value={theme.animation} options={ENUMS.animation} onChange={(v) => setToken("animation", v as ThemeTokens["animation"])} />
          </div>
        )}
      </section>
    </div>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="color"
        value={normalizeHex(value)}
        onChange={(e) => onChange(e.target.value)}
        className="size-9 cursor-pointer rounded-md border bg-transparent"
        aria-label={label}
      />
      <span className="flex-1 text-sm">{label}</span>
      <Input className="w-28 font-mono text-xs" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function EnumSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ContrastHint({ label, ratio }: { label: string; ratio: number }) {
  const ok = ratio >= 4.5;
  if (ok) return null;
  return (
    <div className="flex items-center gap-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
      <AlertTriangle className="size-3.5" />
      {label}: contraste {ratio.toFixed(1)}:1 (recomendado ≥ 4.5:1)
    </div>
  );
}

/* ---- contrast helpers (WCAG relative luminance) ---- */
function normalizeHex(hex: string): string {
  const m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return "#000000";
  let h = m[1]!;
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return `#${h}`;
}

function luminance(hex: string): number {
  const h = normalizeHex(hex).slice(1);
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
