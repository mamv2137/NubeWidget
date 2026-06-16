"use client";

import { useEffect, useRef, useState } from "react";
import { Trash2, Plus, Search, Loader2 } from "lucide-react";
import type { ContentField } from "@nube/blocks";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, type ProductOption } from "@/lib/client";

type Config = Record<string, unknown>;

/**
 * Generic Contenido-tab renderer. Controls are produced from the block definition's
 * `contentFields` (registry-driven) — the editor has zero block-specific code, so adding a
 * block needs no editor changes.
 */
export function ContentFields({
  fields,
  config,
  variant,
  onChange,
}: {
  fields: ContentField[];
  config: Config;
  /** current structural variant; fields with a `variants` scope only show when it matches. */
  variant?: string;
  onChange: (next: Config) => void;
}) {
  function set(key: string, value: unknown) {
    onChange({ ...config, [key]: value });
  }

  const visible = fields.filter((f) => !f.variants || (variant != null && f.variants.includes(variant)));

  return (
    <div className="space-y-5">
      {visible.map((field) => (
        <FieldRenderer key={field.key} field={field} value={config[field.key]} onChange={(v) => set(field.key, v)} />
      ))}
    </div>
  );
}

function FieldRenderer({
  field,
  value,
  onChange,
}: {
  field: ContentField;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  switch (field.kind) {
    case "text":
      return (
        <Field label={field.label} required={field.required}>
          <Input
            value={(value as string) ?? ""}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "textarea":
      return (
        <Field label={field.label}>
          <Textarea
            value={(value as string) ?? ""}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "switch":
      return (
        <div className="flex items-center justify-between rounded-md border p-3">
          <div>
            <Label>{field.label}</Label>
            {field.help && <p className="text-xs text-[var(--muted-foreground)]">{field.help}</p>}
          </div>
          <Switch checked={Boolean(value)} onCheckedChange={(c) => onChange(c)} />
        </div>
      );
    case "select":
      return (
        <Field label={field.label}>
          <Select value={(value as string) ?? ""} onValueChange={onChange}>
            <SelectTrigger>
              <SelectValue placeholder="Elegir…" />
            </SelectTrigger>
            <SelectContent>
              {field.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      );
    case "range": {
      const min = field.min ?? 0;
      const max = field.max ?? 100;
      const step = field.step ?? 1;
      const num = typeof value === "number" ? value : min;
      return (
        <Field label={field.label}>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={num}
              onChange={(e) => onChange(Number(e.target.value))}
              className="flex-1 accent-[var(--primary)]"
            />
            <span className="w-10 text-right text-sm tabular-nums">{num}%</span>
          </div>
          {field.help && <p className="text-xs text-[var(--muted-foreground)]">{field.help}</p>}
        </Field>
      );
    }
    case "product-picker":
      return <ProductPicker field={field} value={(value as ProductItem[]) ?? []} onChange={onChange} />;
    case "repeater":
      return <Repeater field={field} value={(value as Config[]) ?? []} onChange={onChange} />;
    default:
      return null;
  }
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label} {required && <span className="text-[var(--destructive)]">*</span>}
      </Label>
      {children}
    </div>
  );
}

interface ProductItem {
  id: string;
  title?: string;
  image?: string;
  price?: string;
  /** variant options offered to shoppers (Talle/Color…), auto-filled from the store product. */
  variants?: { id: string; label: string }[];
}

/** Read-only preview of a product's variants — confirms what shoppers will see in the widget. */
function VariantPreview({ options }: { options: { id: string; label: string }[] }) {
  const [v, setV] = useState(options[0]?.label ?? "");
  return (
    <Select value={v} onValueChange={setV}>
      <SelectTrigger className="h-7 w-auto gap-1.5 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.id || o.label} value={o.label} className="text-xs">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ProductPicker({
  field,
  value,
  onChange,
}: {
  field: Extract<ContentField, { kind: "product-picker" }>;
  value: ProductItem[];
  onChange: (v: ProductItem[]) => void;
}) {
  const max = field.max ?? 99;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(true);
      setError(null);
      api
        .searchProducts(query)
        .then((r) => setResults(r.products))
        .catch(() => setError("No se pudieron cargar los productos de tu tienda"))
        .finally(() => setLoading(false));
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  const selectedIds = new Set(value.map((v) => v.id));

  function add(p: ProductOption) {
    if (selectedIds.has(p.id) || value.length >= max) return;
    const variants = p.variants
      ?.map((v) => ({ id: v.id, label: v.label }))
      .filter((v) => v.label)
      .slice(0, 100);
    onChange([
      ...value,
      { id: p.id, title: p.title, image: p.image, price: p.price, ...(variants?.length ? { variants } : {}) },
    ]);
  }

  return (
    <div className="space-y-3">
      <Label>{field.label}</Label>

      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-md border p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {item.image ? (
                <img src={item.image} alt="" className="size-10 rounded object-cover" />
              ) : (
                <div className="size-10 rounded bg-[var(--muted)]" />
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="truncate text-sm">{item.title || item.id}</div>
                <div className="flex items-center gap-2">
                  {item.price && <span className="text-xs text-[var(--muted-foreground)]">${item.price}</span>}
                  {item.variants && item.variants.length > 0 && <VariantPreview options={item.variants} />}
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => onChange(value.filter((v) => v.id !== item.id))}>
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {value.length < max && (
        <div className="rounded-md border p-2">
          <div className="flex items-center gap-2 px-1 pb-2">
            <Search className="size-4 text-[var(--muted-foreground)]" />
            <input
              className="w-full bg-transparent text-sm outline-none"
              placeholder="Buscar productos de tu tienda…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {loading && <Loader2 className="size-4 animate-spin text-[var(--muted-foreground)]" />}
          </div>
          {error && <p className="px-1 text-xs text-[var(--destructive)]">{error}</p>}
          <div className="max-h-56 space-y-1 overflow-auto">
            {results
              .filter((p) => !selectedIds.has(p.id))
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => add(p)}
                  className="flex w-full items-center gap-3 rounded-md p-1.5 text-left transition-colors hover:bg-[var(--accent)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image ? (
                    <img src={p.image} alt="" className="size-9 rounded object-cover" />
                  ) : (
                    <div className="size-9 rounded bg-[var(--muted)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{p.title || p.id}</div>
                    {p.price && <div className="text-xs text-[var(--muted-foreground)]">${p.price}</div>}
                  </div>
                  <Plus className="size-4 text-[var(--muted-foreground)]" />
                </button>
              ))}
            {!loading && results.length === 0 && (
              <p className="px-1 py-2 text-xs text-[var(--muted-foreground)]">Sin resultados.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Repeater({
  field,
  value,
  onChange,
}: {
  field: Extract<ContentField, { kind: "repeater" }>;
  value: Config[];
  onChange: (v: Config[]) => void;
}) {
  const max = field.max ?? 99;
  return (
    <div className="space-y-3">
      <Label>{field.label}</Label>
      {value.map((item, i) => (
        <div key={i} className="space-y-3 rounded-md border p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {field.itemLabel} {i + 1}
            </span>
            <Button variant="ghost" size="icon" onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <Trash2 className="size-4" />
            </Button>
          </div>
          {field.fields.map((sub) => (
            <FieldRenderer
              key={sub.key}
              field={sub}
              value={item[sub.key]}
              onChange={(v) => onChange(value.map((it, j) => (j === i ? { ...it, [sub.key]: v } : it)))}
            />
          ))}
        </div>
      ))}
      {value.length < max && (
        <Button variant="outline" size="sm" onClick={() => onChange([...value, {}])}>
          <Plus className="size-4" /> Agregar {field.itemLabel.toLowerCase()}
        </Button>
      )}
    </div>
  );
}
