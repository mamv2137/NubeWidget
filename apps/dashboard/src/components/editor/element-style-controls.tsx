"use client";

import { AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import type { StyleProps } from "@nube/contracts";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** Editable color roles (cascade refs) shown in the color picker. */
const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: "accent", label: "Acento (marca)" },
  { value: "accentText", label: "Texto sobre acento" },
  { value: "text", label: "Texto" },
  { value: "bg", label: "Fondo" },
  { value: "surface", label: "Superficie" },
  { value: "muted", label: "Tenue" },
  { value: "border", label: "Borde" },
];
const ROLE_SET = new Set(ROLE_OPTIONS.map((r) => r.value));
const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

const INHERIT = "__inherit__";
const CUSTOM = "__custom__";
const TRANSPARENT = "transparent";

export function ElementStyleControls({
  value,
  onChange,
}: {
  value: StyleProps;
  onChange: (next: StyleProps) => void;
}) {
  function set<K extends keyof StyleProps>(key: K, v: StyleProps[K] | undefined) {
    const next = { ...value };
    if (v === undefined) delete next[key];
    else next[key] = v;
    onChange(next);
  }

  return (
    <div className="space-y-5">
      <Field label="Alineación">
        <div className="flex rounded-md border p-0.5">
          {([
            ["left", AlignLeft],
            ["center", AlignCenter],
            ["right", AlignRight],
          ] as const).map(([a, Icon]) => (
            <button
              key={a}
              type="button"
              aria-label={a}
              onClick={() => set("textAlign", value.textAlign === a ? undefined : a)}
              className={cn(
                "flex flex-1 items-center justify-center rounded p-1.5",
                value.textAlign === a ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50",
              )}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-3 gap-2">
        <EnumField label="Fuente" value={value.fontFamily} options={["inherit", "sans", "serif", "mono"]} onChange={(v) => set("fontFamily", v as StyleProps["fontFamily"])} />
        <EnumField label="Tamaño" value={value.fontSize} options={["xs", "sm", "base", "lg", "xl", "2xl"]} onChange={(v) => set("fontSize", v as StyleProps["fontSize"])} />
        <EnumField label="Peso" value={value.fontWeight} options={["normal", "medium", "semibold", "bold"]} onChange={(v) => set("fontWeight", v as StyleProps["fontWeight"])} />
      </div>

      <ColorField label="Color de texto" value={value.textColor} onChange={(v) => set("textColor", v as StyleProps["textColor"])} />
      <ColorField label="Fondo" value={value.background} onChange={(v) => set("background", v as StyleProps["background"])} allowTransparent />

      <div className="space-y-3 rounded-md border border-dashed p-3">
        <p className="text-xs font-medium text-muted-foreground">Hover</p>
        <ColorField
          label="Color de texto (hover)"
          value={value.hover?.textColor}
          onChange={(v) => {
            const hover = { ...value.hover };
            if (v === undefined) delete hover.textColor;
            else hover.textColor = v as NonNullable<StyleProps["hover"]>["textColor"];
            set("hover", Object.keys(hover).length ? hover : undefined);
          }}
        />
        <ColorField
          label="Fondo (hover)"
          value={value.hover?.background}
          onChange={(v) => {
            const hover = { ...value.hover };
            if (v === undefined) delete hover.background;
            else hover.background = v as NonNullable<StyleProps["hover"]>["background"];
            set("hover", Object.keys(hover).length ? hover : undefined);
          }}
          allowTransparent
        />
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function EnumField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: string[];
  onChange: (v: string | undefined) => void;
}) {
  return (
    <Field label={label}>
      <Select value={value ?? INHERIT} onValueChange={(v) => onChange(v === INHERIT ? undefined : v)}>
        <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={INHERIT}>Heredar</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o}>{o}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function ColorField({
  label,
  value,
  onChange,
  allowTransparent,
}: {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  allowTransparent?: boolean;
}) {
  const mode =
    value === undefined ? INHERIT : value === TRANSPARENT ? TRANSPARENT : ROLE_SET.has(value) ? value : CUSTOM;
  const customHex = mode === CUSTOM ? value! : "#000000";

  return (
    <Field label={label}>
      <div className="flex gap-2">
        <Select
          value={mode}
          onValueChange={(v) => {
            if (v === INHERIT) onChange(undefined);
            else if (v === TRANSPARENT) onChange(TRANSPARENT);
            else if (v === CUSTOM) onChange(customHex);
            else onChange(v); // a role
          }}
        >
          <SelectTrigger className="h-8 flex-1"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={INHERIT}>Heredar</SelectItem>
            {allowTransparent && <SelectItem value={TRANSPARENT}>Transparente</SelectItem>}
            {ROLE_OPTIONS.map((r) => (
              <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
            ))}
            <SelectItem value={CUSTOM}>Personalizado…</SelectItem>
          </SelectContent>
        </Select>
        {mode === CUSTOM && (
          <input
            type="color"
            value={HEX_RE.test(customHex) ? customHex : "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="size-8 shrink-0 cursor-pointer rounded-md border bg-transparent"
            aria-label={`${label} color`}
          />
        )}
      </div>
      {mode === CUSTOM && (
        <Input className="mt-1.5 w-28 font-mono text-xs" value={customHex} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}
