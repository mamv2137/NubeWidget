"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { api, ClientApiError } from "@/lib/client";

/**
 * Activates/deactivates a block. Activation runs full config validation server-side, so a
 * draft with invalid config (e.g. a bundle with no products) will refuse to activate.
 */
export function BlockStatusToggle({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(active);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onToggle(next: boolean) {
    setError(null);
    const previous = checked;
    setChecked(next);
    api
      .updateBlock(id, { status: next ? "active" : "inactive" })
      .then(() => startTransition(() => router.refresh()))
      .catch((e: unknown) => {
        setChecked(previous);
        setError(e instanceof ClientApiError ? e.message : "No se pudo cambiar el estado");
      });
  }

  return (
    <div className="flex items-center gap-2">
      <Switch id={`s-${id}`} checked={checked} disabled={pending} onCheckedChange={onToggle} />
      <Label htmlFor={`s-${id}`} className="text-xs text-[var(--muted-foreground)]">
        {checked ? "Activo" : "Inactivo"}
      </Label>
      {error && <span className="text-xs text-[var(--destructive)]">{error}</span>}
    </div>
  );
}
