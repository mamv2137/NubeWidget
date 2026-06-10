import { eq, schema, withStore } from "@nube/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireStorePage } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const storeId = await requireStorePage();
  const store = await withStore(storeId, async (tx) => {
    const rows = await tx.select().from(schema.stores).where(eq(schema.stores.id, storeId)).limit(1);
    return rows[0] ?? null;
  });

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Uso & plan</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">Tu plan actual y consumo del período.</p>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Plan</CardTitle>
          <Badge>{store?.planKey ?? "free"}</Badge>
        </CardHeader>
        <CardContent className="text-sm text-[var(--muted-foreground)]">
          La medición de uso y los límites por plan se activan en la fase F6.
        </CardContent>
      </Card>
    </div>
  );
}
