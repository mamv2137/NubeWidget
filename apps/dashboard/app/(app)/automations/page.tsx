import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default function AutomationsPage() {
  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Automatizaciones</h1>
      <p className="mb-6 text-sm text-[var(--muted-foreground)]">
        Recipes basadas en eventos para reaccionar a la intención del comprador.
      </p>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Próximamente (F5)</CardTitle>
          <CardDescription>
            El motor de workflows (Inngest) y el catálogo de recipes se implementan en la fase F5.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-[var(--muted-foreground)]">
          Acá vas a activar recipes como “dejó email/WhatsApp” o “interactuó y no agregó al carrito”,
          configurar sus acciones y ver el historial de ejecuciones.
        </CardContent>
      </Card>
    </div>
  );
}
