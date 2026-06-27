import { notFound } from "next/navigation";
import { getCatalogEntry } from "@nube/blocks";
import { requireStorePage } from "@/lib/session";
import { getInstance } from "@/lib/blocks-service";
import { BlockEditor, type EditorInstance } from "@/components/editor/block-editor";

export const dynamic = "force-dynamic";

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const storeId = await requireStorePage();
  const { id } = await params;
  const instance = await getInstance(storeId, id);
  if (!instance) notFound();
  const catalog = getCatalogEntry(instance.definitionKey);
  if (!catalog) notFound();

  const editorInstance: EditorInstance = {
    id: instance.id,
    definitionKey: instance.definitionKey,
    name: instance.name,
    status: instance.status,
    structuralVariant: instance.structuralVariant,
    theme: instance.theme,
    config: instance.config as Record<string, unknown>,
    elementStyles: instance.elementStyles ?? {},
  };

  return <BlockEditor instance={editorInstance} catalog={catalog} />;
}
