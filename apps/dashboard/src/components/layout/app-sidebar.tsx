"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Blocks, Workflow, Gauge, Store, X, BarChart3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { StoreInfo } from "@/lib/store-service";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/blocks", label: "Widgets", icon: Blocks },
  { href: "/metrics", label: "Métricas", icon: BarChart3 },
  { href: "/automations", label: "Automatizaciones", icon: Workflow },
  { href: "/usage", label: "Uso & plan", icon: Gauge },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function SidebarContent({ store, collapsed }: { store: StoreInfo | null; collapsed: boolean }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <Link
        href="/blocks"
        className={cn("flex h-14 items-center border-b px-4 font-semibold tracking-tight", collapsed && "justify-center px-0")}
      >
        {collapsed ? <Blocks className="size-5" /> : "NubeWidgets"}
      </Link>

      <nav className="flex flex-1 flex-col gap-1 p-2">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {!collapsed && label}
            </Link>
          );
        })}
      </nav>

      {store && <StoreCard store={store} collapsed={collapsed} />}
    </div>
  );
}

function StoreCard({ store, collapsed }: { store: StoreInfo; collapsed: boolean }) {
  const title = store.name?.trim() || store.domain || "Tienda sin nombre";
  if (collapsed) {
    return (
      <div className="border-t p-2" title={`${title} · ${store.tnStoreId}`}>
        <div className="mx-auto flex size-9 items-center justify-center rounded-md border bg-background">
          <Store className="size-4" />
        </div>
      </div>
    );
  }
  return (
    <div className="m-2 rounded-md border bg-background p-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
        <Store className="size-3" /> Editando la tienda
      </div>
      <div className="truncate text-sm font-medium" title={title}>{title}</div>
      <dl className="mt-1 space-y-0.5 text-xs text-muted-foreground">
        <div className="flex justify-between gap-2">
          <dt>ID Tiendanube</dt>
          <dd className="font-mono text-foreground">{store.tnStoreId}</dd>
        </div>
        {store.domain && <div className="truncate" title={store.domain}>{store.domain}</div>}
        <div className="flex justify-between gap-2">
          <dt>Plan</dt>
          <dd className="capitalize">{store.planKey}</dd>
        </div>
      </dl>
    </div>
  );
}

export function AppSidebar({
  store,
  collapsed,
  mobileOpen,
  onMobileClose,
}: {
  store: StoreInfo | null;
  collapsed: boolean;
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  return (
    <>
      {/* Desktop: persistent, collapsible to an icon rail. */}
      <aside
        className={cn(
          "hidden shrink-0 border-r bg-card transition-[width] duration-200 md:block",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className="sticky top-0 h-dvh">
          <SidebarContent store={store} collapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile: off-canvas drawer. */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={onMobileClose} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r bg-card shadow-xl">
            <button
              onClick={onMobileClose}
              aria-label="Cerrar menú"
              className="absolute top-3 right-3 rounded-md p-1 text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </button>
            <SidebarContent store={store} collapsed={false} />
          </aside>
        </div>
      )}
    </>
  );
}
