"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Loader2, Plus, Trash2 } from "lucide-react";
import { api, type ProductOption } from "@/lib/client";

interface SelectedProduct {
  id: string;
  title?: string;
  image?: string;
}

/**
 * A standalone product search + multi-select component that resolves product IDs from the
 * connected Tiendanube store. Returns an array of selected product IDs via `onChange`.
 *
 * Used both in content-fields (full product data for block config) and in placement-editor
 * (IDs only for PlacementRules conditions).
 */
export function ProductIdPicker({
  value,
  onChange,
  max = 50,
  label,
  placeholder = "Buscar productos de tu tienda…",
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  max?: number;
  label?: string;
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductOption[]>([]);
  const [selected, setSelected] = useState<SelectedProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync incoming value → selected display list (pre-populate titles on mount)
  useEffect(() => {
    setSelected((prev) => {
      const prevMap = new Map(prev.map((p) => [p.id, p]));
      return value.map((id) => prevMap.get(id) ?? { id });
    });
  }, [value]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(true);
      setError(null);
      api
        .searchProducts(query)
        .then((r) => setResults(r.products))
        .catch(() => setError("No se pudieron cargar los productos"))
        .finally(() => setLoading(false));
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  const selectedIds = new Set(value);

  function add(p: ProductOption) {
    if (selectedIds.has(p.id) || value.length >= max) return;
    const next = [...selected, { id: p.id, title: p.title, image: p.image }];
    setSelected(next);
    onChange(next.map((s) => s.id));
  }

  function remove(id: string) {
    const next = selected.filter((s) => s.id !== id);
    setSelected(next);
    onChange(next.map((s) => s.id));
  }

  return (
    <div className="space-y-2">
      {label && <p className="text-sm font-medium leading-none">{label}</p>}

      {selected.length > 0 && (
        <div className="space-y-1.5">
          {selected.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-md border px-2 py-1.5">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt="" className="size-8 rounded object-cover" />
              ) : (
                <div className="size-8 rounded bg-[var(--muted)]" />
              )}
              <span className="min-w-0 flex-1 truncate text-sm">{item.title || item.id}</span>
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="shrink-0 rounded p-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                aria-label="Quitar"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {value.length < max && (
        <div className="rounded-md border p-2">
          <div className="flex items-center gap-2 px-1 pb-2">
            <Search className="size-4 shrink-0 text-[var(--muted-foreground)]" />
            <input
              className="w-full bg-transparent text-sm outline-none"
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {loading && <Loader2 className="size-4 animate-spin text-[var(--muted-foreground)]" />}
          </div>
          {error && <p className="px-1 text-xs text-[var(--destructive)]">{error}</p>}
          <div className="max-h-52 space-y-0.5 overflow-auto">
            {results
              .filter((p) => !selectedIds.has(p.id))
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => add(p)}
                  className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-[var(--accent)]"
                >
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" className="size-8 rounded object-cover" />
                  ) : (
                    <div className="size-8 rounded bg-[var(--muted)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{p.title || p.id}</div>
                    {p.price && <div className="text-xs text-[var(--muted-foreground)]">${p.price}</div>}
                  </div>
                  <Plus className="size-4 shrink-0 text-[var(--muted-foreground)]" />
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
