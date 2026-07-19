import Link from "next/link";
import { Plus, TriangleAlert } from "lucide-react";
import { getDefinition } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireStorePage } from "@/lib/session";
import { listInstances } from "@/lib/blocks-service";
import { BlockStatusToggle } from "@/components/block-status-toggle";
import { DeleteBlockButton } from "@/components/delete-block-button";
import { StaticPreview } from "@/components/editor/static-preview";

export const dynamic = "force-dynamic";

export default async function BlocksPage() {
  const storeId = await requireStorePage();
  const blocks = await listInstances(storeId);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex items-center justify-between">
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
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-[var(--border)] py-20 text-center">
          <p className="text-sm text-[var(--muted-foreground)]">Todavía no creaste ningún widget.</p>
          <Button asChild>
            <Link href="/app/widgets/new">
              <Plus className="size-4" /> Crear mi primer widget
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {blocks.map((b) => {
            const def = getDefinition(b.definitionKey);
            return (
              <div
                key={b.id}
                className="group relative h-[300px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] transition-shadow hover:shadow-lg"
              >
                {/* Live preview fills the card, scales on hover */}
                <div className="pointer-events-none absolute inset-0 flex origin-top items-start justify-center overflow-hidden p-5 transition-transform duration-500 ease-out group-hover:scale-[1.04]">
                  <StaticPreview
                    definitionKey={b.definitionKey}
                    variant={b.structuralVariant}
                    theme={b.theme}
                    config={b.config as Record<string, unknown>}
                  />
                </div>

                {/* Gradient fade so the preview dissolves into the footer */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%]"
                  style={{
                    background:
                      "linear-gradient(to top, var(--card) 32%, color-mix(in srgb, var(--card) 70%, transparent) 62%, transparent)",
                  }}
                />

                {/* Whole card is a link to the editor */}
                <Link
                  href={`/app/widgets/${b.id}`}
                  aria-label={`Editar ${b.name}`}
                  className="absolute inset-0 z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]"
                />

                {/* Status badge (top-right overlay) */}
                <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2">
                  {!b.hasPlacement && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 shadow-sm">
                      <TriangleAlert className="size-3" /> Sin ubicación
                    </span>
                  )}
                  <Badge variant={b.status === "active" ? "success" : "muted"} className="text-[10px] shadow-sm">
                    {b.status === "active" ? "Activo" : "Inactivo"}
                  </Badge>
                </div>

                {/* Footer: name + what it does + controls */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-4">
                  <h3 className="text-sm font-semibold leading-tight">{b.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)]">
                    {def?.description ?? def?.name ?? b.definitionKey}
                  </p>
                  <div className="pointer-events-auto mt-3 flex items-center justify-between">
                    <BlockStatusToggle id={b.id} active={b.status === "active"} />
                    <DeleteBlockButton id={b.id} name={b.name} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
