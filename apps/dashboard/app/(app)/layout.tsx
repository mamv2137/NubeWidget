import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Blocks, Workflow, Gauge, Store } from "lucide-react";
import { getStoreSession } from "@/lib/session";
import { getStoreInfo } from "@/lib/store-service";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/blocks", label: "Widgets", icon: Blocks },
  { href: "/automations", label: "Automatizaciones", icon: Workflow },
  { href: "/usage", label: "Uso & plan", icon: Gauge },
];

export default async function AppLayout({ children }: { children: ReactNode }) {
  const storeId = await getStoreSession();
  if (!storeId) redirect("/");
  const store = await getStoreInfo(storeId);

  return (
    <div className="flex min-h-dvh">
      <aside className="flex w-60 shrink-0 flex-col border-r bg-[var(--card)] p-4">
        <Link href="/blocks" className="mb-6 px-2 text-lg font-semibold tracking-tight">
          NubeWidgets
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>

        {store && <StoreCard store={store} />}
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}

function StoreCard({ store }: { store: NonNullable<Awaited<ReturnType<typeof getStoreInfo>>> }) {
  const title = store.name?.trim() || store.domain || "Tienda sin nombre";
  return (
    <div className="mt-auto rounded-md border bg-[var(--background)] p-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
        <Store className="size-3" /> Editando la tienda
      </div>
      <div className="truncate text-sm font-medium" title={title}>{title}</div>
      <dl className="mt-1 space-y-0.5 text-xs text-[var(--muted-foreground)]">
        <div className="flex justify-between gap-2">
          <dt>ID Tiendanube</dt>
          <dd className="font-mono text-[var(--foreground)]">{store.tnStoreId}</dd>
        </div>
        {store.domain && (
          <div className="truncate" title={store.domain}>{store.domain}</div>
        )}
        <div className="flex justify-between gap-2">
          <dt>Plan</dt>
          <dd className="capitalize">{store.planKey}</dd>
        </div>
      </dl>
      <div className="mt-1.5 truncate font-mono text-[10px] text-[var(--muted-foreground)]" title={store.id}>
        {store.id}
      </div>
    </div>
  );
}
