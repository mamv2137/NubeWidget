import Link from "next/link";
import { Plus } from "lucide-react";
import { getDefinition } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireStorePage } from "@/lib/session";
import { listInstances } from "@/lib/blocks-service";
import { BlockStatusToggle } from "@/components/block-status-toggle";

export const dynamic = "force-dynamic";

export default async function BlocksPage() {
  const storeId = await requireStorePage();
  const blocks = await listInstances(storeId);

  return (
    <div className="mx-auto max-w-5xl p-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bloques</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Tus Smart Blocks. Activá los que quieras mostrar en tu tienda.
          </p>
        </div>
        <Button asChild>
          <Link href="/blocks/new">
            <Plus className="size-4" /> Nuevo bloque
          </Link>
        </Button>
      </header>

      {blocks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-[var(--muted-foreground)]">Todavía no creaste ningún bloque.</p>
            <Button asChild>
              <Link href="/blocks/new">
                <Plus className="size-4" /> Crear mi primer bloque
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {blocks.map((b) => {
            const def = getDefinition(b.definitionKey);
            return (
              <Card key={b.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{b.name}</CardTitle>
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">{def?.name ?? b.definitionKey}</p>
                  </div>
                  <Badge variant={b.status === "active" ? "success" : "muted"}>
                    {b.status === "active" ? "Activo" : "Inactivo"}
                  </Badge>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <BlockStatusToggle id={b.id} active={b.status === "active"} />
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/blocks/${b.id}`}>Editar</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
