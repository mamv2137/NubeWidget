import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Blocks, Workflow, Gauge } from "lucide-react";
import { getStoreSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/blocks", label: "Widgets", icon: Blocks },
  { href: "/automations", label: "Automatizaciones", icon: Workflow },
  { href: "/usage", label: "Uso & plan", icon: Gauge },
];

export default async function AppLayout({ children }: { children: ReactNode }) {
  const storeId = await getStoreSession();
  if (!storeId) redirect("/");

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
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
