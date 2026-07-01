"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { StoreInfo } from "@/lib/store-service";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./app-sidebar";
import { AppBreadcrumb } from "./app-header";

/** `/app/widgets/*` segments that are NOT the editor (render with normal page chrome). */
const NON_EDITOR_WIDGET_SEGMENTS = new Set(["new"]);

function isEditorRoute(pathname: string): boolean {
  const m = pathname.match(/^\/app\/widgets\/([^/]+)\/?$/);
  return !!m && !NON_EDITOR_WIDGET_SEGMENTS.has(m[1]!);
}

export function AppShell({ store, children }: { store: StoreInfo | null; children: ReactNode }) {
  const pathname = usePathname();
  // The editor fills the viewport and owns its internal scroll, so the shell pins the
  // height and drops the main padding instead of letting the page grow/scroll.
  const editor = isEditorRoute(pathname);

  return (
    <SidebarProvider className={editor ? "h-svh overflow-hidden" : undefined}>
      <AppSidebar store={store} />
      <SidebarInset className={editor ? "overflow-hidden" : undefined}>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <AppBreadcrumb />
          </div>
        </header>
        <main className={cn(editor ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "flex-1 overflow-auto p-4 md:p-6")}>
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
