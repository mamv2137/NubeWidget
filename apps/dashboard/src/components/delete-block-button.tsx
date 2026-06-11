"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";

export function DeleteBlockButton({ id, name, redirectTo }: { id: string; name: string; redirectTo?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm(`¿Eliminar "${name}"? Esta acción no se puede deshacer.`)) return;
    setBusy(true);
    try {
      await api.deleteBlock(id);
      startTransition(() => {
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      });
    } catch {
      setBusy(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={onDelete} disabled={busy || pending} aria-label="Eliminar widget">
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
    </Button>
  );
}
