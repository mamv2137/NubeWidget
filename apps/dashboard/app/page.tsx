import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStoreSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ install?: string }>;
}) {
  const { install } = await searchParams;
  const storeId = await getStoreSession();
  if (storeId && install !== "error") redirect("/blocks");

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">NubeWidgets</CardTitle>
          <CardDescription>
            Smart Blocks de conversión + automatizaciones para tu Tiendanube.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {install === "error" && (
            <p className="text-sm text-[var(--destructive)]">
              Hubo un problema durante la instalación. Reintentá.
            </p>
          )}
          <Button asChild size="lg" className="w-fit">
            <a href="/api/auth/install">Conectar tienda Tiendanube</a>
          </Button>
          <p className="text-sm text-[var(--muted-foreground)]">
            Vas a autorizar la app en Tiendanube y volver acá para crear tu primer widget.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
