import Link from "next/link";
import { Plus, TriangleAlert } from "lucide-react";
import { getDefinition } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireStorePage } from "@/lib/session";
import { listInstances } from "@/lib/blocks-service";
import { BlockStatusToggle } from "@/components/block-status-toggle";
import { DeleteBlockButton } from "@/components/delete-block-button";

export const dynamic = "force-dynamic";

export default async function BlocksPage() {
  const storeId = await requireStorePage();
  const blocks = await listInstances(storeId);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Widgets</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Tus Smart Widgets. Activá los que quieras mostrar en tu tienda.
          </p>
        </div>
        <Button asChild>
          <Link href="/app/widgets/new">
            <Plus className="size-4" /> Nuevo widget
          </Link>
        </Button>
      </header>

      {blocks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-[var(--muted-foreground)]">Todavía no creaste ningún widget.</p>
            <Button asChild>
              <Link href="/app/widgets/new">
                <Plus className="size-4" /> Crear mi primer widget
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
                    {!b.hasPlacement && (
                      <Link
                        href={`/app/widgets/${b.id}?step=ubicacion`}
                        className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-100"
                        title="Este widget no tiene una ubicación configurada, así que no se muestra en la tienda."
                      >
                        <TriangleAlert className="size-3.5" /> Falta ubicación
                      </Link>
                    )}
                  </div>
                  <Badge variant={b.status === "active" ? "success" : "muted"}>
                    {b.status === "active" ? "Activo" : "Inactivo"}
                  </Badge>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <BlockStatusToggle id={b.id} active={b.status === "active"} />
                  <div className="flex items-center gap-1">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/app/widgets/${b.id}`}>Editar</Link>
                    </Button>
                    <DeleteBlockButton id={b.id} name={b.name} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
