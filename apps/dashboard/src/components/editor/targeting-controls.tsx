"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { TargetingRule } from "@nube/contracts";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ClientApiError } from "@/lib/client";

type TargetingType = "all" | "products" | "categories";

function ruleToForm(rule: TargetingRule | null | undefined): {
  type: TargetingType;
  productIds: string;
  categoryIds: string;
  categoryHandles: string;
} {
  if (!rule || rule.type === "all") {
    return { type: "all", productIds: "", categoryIds: "", categoryHandles: "" };
  }
  if (rule.type === "products") {
    return { type: "products", productIds: rule.productIds.join(", "), categoryIds: "", categoryHandles: "" };
  }
  return {
    type: "categories",
    productIds: "",
    categoryIds: (rule.categoryIds ?? []).join(", "),
    categoryHandles: (rule.categoryHandles ?? []).join(", "),
  };
}

function formToRule(
  type: TargetingType,
  productIds: string,
  categoryIds: string,
  categoryHandles: string,
): TargetingRule | null {
  if (type === "all") return null;
  if (type === "products") {
    const ids = productIds
      .split(",")
      .map((v) => parseInt(v.trim(), 10))
      .filter((n) => Number.isFinite(n));
    if (ids.length === 0) return null;
    return { type: "products", productIds: ids };
  }
  const ids = categoryIds
    .split(",")
    .map((v) => parseInt(v.trim(), 10))
    .filter((n) => Number.isFinite(n));
  const handles = categoryHandles
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  if (ids.length === 0 && handles.length === 0) return null;
  return {
    type: "categories",
    ...(ids.length > 0 ? { categoryIds: ids } : {}),
    ...(handles.length > 0 ? { categoryHandles: handles } : {}),
  };
}

/**
 * Controls for the client-side targeting rule of a placement.
 *
 * This is evaluated in the browser by the storefront runtime (complementary to the
 * server-side placement conditions). It enables:
 * - Re-evaluation when the grid observer detects new product cards (PLPs)
 * - Category handle matching via JSON-LD breadcrumb extraction
 */
export function TargetingControls({
  placementId,
  initialTargeting,
  onSaved,
}: {
  placementId: string;
  initialTargeting?: TargetingRule | null;
  onSaved?: (targeting: TargetingRule | null) => void;
}) {
  const form = ruleToForm(initialTargeting);
  const [type, setType] = useState<TargetingType>(form.type);
  const [productIds, setProductIds] = useState(form.productIds);
  const [categoryIds, setCategoryIds] = useState(form.categoryIds);
  const [categoryHandles, setCategoryHandles] = useState(form.categoryHandles);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const targeting = formToRule(type, productIds, categoryIds, categoryHandles);
      await api.updatePlacement(placementId, { anchor: undefined as unknown as null, targeting });
      onSaved?.(targeting);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo guardar el targeting");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-md border bg-[var(--muted)]/40 p-3 text-xs text-[var(--muted-foreground)]">
        <strong className="text-[var(--foreground)]">Targeting client-side:</strong> el runtime evalúa esta regla
        en el navegador, incluso cuando el grid de productos se actualiza dinámicamente (scroll infinito, filtros AJAX).
        Complementa las condiciones de ubicación (server-side).
      </div>

      <div className="space-y-2">
        <Label className="text-xs text-[var(--muted-foreground)]">Mostrar en</Label>
        <Select value={type} onValueChange={(v) => setType(v as TargetingType)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las páginas</SelectItem>
            <SelectItem value="products">Productos específicos</SelectItem>
            <SelectItem value="categories">Categorías específicas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {type === "products" && (
        <div className="space-y-1">
          <Label className="text-xs text-[var(--muted-foreground)]">IDs de producto (separados por coma)</Label>
          <Input
            placeholder="123, 456, 789"
            value={productIds}
            onChange={(e) => setProductIds(e.target.value)}
          />
        </div>
      )}

      {type === "categories" && (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs text-[var(--muted-foreground)]">IDs de categoría (separados por coma)</Label>
            <Input
              placeholder="10, 20"
              value={categoryIds}
              onChange={(e) => setCategoryIds(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-[var(--muted-foreground)]">
              Slugs de categoría (separados por coma, desde el JSON-LD de la página)
            </Label>
            <Input
              placeholder="remeras, pantalones"
              value={categoryHandles}
              onChange={(e) => setCategoryHandles(e.target.value)}
            />
          </div>
        </div>
      )}

      {error && <p className="text-xs text-[var(--destructive)]">{error}</p>}

      <Button size="sm" variant="outline" onClick={save} disabled={saving}>
        {saving ? <Loader2 className="mr-1.5 size-3 animate-spin" /> : null}
        {saved ? "Guardado" : "Guardar targeting"}
      </Button>
    </div>
  );
}
