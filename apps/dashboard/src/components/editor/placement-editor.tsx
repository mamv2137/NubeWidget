"use client";

import { useEffect, useState } from "react";
import { Trash2, Plus, Loader2 } from "lucide-react";
import type { PlacementLocation } from "@nube/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ClientApiError, type PlacementDTO } from "@/lib/client";

const LOCATION_LABEL: Record<PlacementLocation, string> = { pdp: "Página de producto (PDP)", cart: "Carrito" };
const COND_LABEL: Record<string, string> = { product: "Producto", category: "Categoría", tag: "Tag" };

export function PlacementEditor({
  blockId,
  supportedPlacements,
}: {
  blockId: string;
  supportedPlacements: PlacementLocation[];
}) {
  const [placements, setPlacements] = useState<PlacementDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [location, setLocation] = useState<PlacementLocation>(supportedPlacements[0] ?? "pdp");
  const [condType, setCondType] = useState<"all" | "product" | "category" | "tag">("all");
  const [values, setValues] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.listPlacements(blockId).then((r) => setPlacements(r.placements)).catch(() => setError("No se pudieron cargar las ubicaciones")).finally(() => setLoading(false));
  }, [blockId]);

  async function add() {
    setAdding(true);
    setError(null);
    try {
      const conditions =
        condType === "all"
          ? []
          : [{ type: condType, op: "in" as const, values: values.split(",").map((v) => v.trim()).filter(Boolean) }];
      const created = await api.createPlacement(blockId, {
        location,
        rules: { match: "all", conditions },
        priority: 0,
        enabled: true,
      });
      setPlacements((p) => [...p, created]);
      setValues("");
      setCondType("all");
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "No se pudo agregar la ubicación");
    } finally {
      setAdding(false);
    }
  }

  async function remove(id: string) {
    await api.deletePlacement(id).catch(() => undefined);
    setPlacements((p) => p.filter((x) => x.id !== id));
  }

  if (loading) return <Loader2 className="size-4 animate-spin" />;

  return (
    <div className="space-y-5">
      {error && <p className="text-sm text-[var(--destructive)]">{error}</p>}

      <div className="space-y-2">
        {placements.length === 0 && (
          <p className="text-sm text-[var(--muted-foreground)]">
            Sin ubicaciones todavía. El bloque no se mostrará hasta que agregues al menos una.
          </p>
        )}
        {placements.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-md border p-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{LOCATION_LABEL[p.location]}</Badge>
              <span className="text-xs text-[var(--muted-foreground)]">
                {p.rules.conditions.length === 0
                  ? "Todas las páginas"
                  : p.rules.conditions.map((c) => `${COND_LABEL[c.type] ?? c.type}: ${c.values.join(", ")}`).join(" · ")}
              </span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(p.id)}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-md border p-4">
        <Label>Agregar ubicación</Label>
        <div className="grid grid-cols-2 gap-3">
          <Select value={location} onValueChange={(v) => setLocation(v as PlacementLocation)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {supportedPlacements.map((l) => (
                <SelectItem key={l} value={l}>{LOCATION_LABEL[l]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={condType} onValueChange={(v) => setCondType(v as typeof condType)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las páginas</SelectItem>
              <SelectItem value="product">Por producto</SelectItem>
              <SelectItem value="category">Por categoría</SelectItem>
              <SelectItem value="tag">Por tag</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {condType !== "all" && (
          <Input placeholder="IDs/valores separados por coma" value={values} onChange={(e) => setValues(e.target.value)} />
        )}
        <Button size="sm" onClick={add} disabled={adding}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Agregar
        </Button>
      </div>
    </div>
  );
}
