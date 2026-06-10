"use client";

import { Trash2, Plus } from "lucide-react";
import type { ContentField } from "@nube/blocks";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Config = Record<string, unknown>;

/**
 * Generic Contenido-tab renderer. Controls are produced from the block definition's
 * `contentFields` (registry-driven) — the editor has zero block-specific code, so adding a
 * block needs no editor changes.
 */
export function ContentFields({
  fields,
  config,
  onChange,
}: {
  fields: ContentField[];
  config: Config;
  onChange: (next: Config) => void;
}) {
  function set(key: string, value: unknown) {
    onChange({ ...config, [key]: value });
  }

  return (
    <div className="space-y-5">
      {fields.map((field) => (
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
  return (
    <div className="space-y-2">
      <Label>{field.label}</Label>
      <p className="text-xs text-[var(--muted-foreground)]">
        Ingresá el ID de producto de Tiendanube (el buscador de productos llega en una próxima versión).
      </p>
      {value.map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input
            placeholder="ID de producto"
            value={item.id}
            onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, id: e.target.value } : v)))}
          />
          <Input
            placeholder="Título (opcional)"
            value={item.title ?? ""}
            onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, title: e.target.value } : v)))}
          />
          <Button variant="ghost" size="icon" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      {value.length < max && (
        <Button variant="outline" size="sm" onClick={() => onChange([...value, { id: "" }])}>
          <Plus className="size-4" /> Agregar producto
        </Button>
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
