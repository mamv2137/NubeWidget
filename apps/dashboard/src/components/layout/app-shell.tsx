"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { StoreInfo } from "@/lib/store-service";
import { AppSidebar } from "./app-sidebar";
import { AppHeader } from "./app-header";

const COLLAPSE_KEY = "nw-sidebar-collapsed";
/** `/blocks/*` segments that are NOT the editor (render inside the shell). */
const NON_EDITOR_BLOCK_SEGMENTS = new Set(["new"]);

function isEditorRoute(pathname: string): boolean {
  const m = pathname.match(/^\/blocks\/([^/]+)\/?$/);
  return !!m && !NON_EDITOR_BLOCK_SEGMENTS.has(m[1]!);
}

export function AppShell({ store, children }: { store: StoreInfo | null; children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (typeof localStorage !== "undefined" && localStorage.getItem(COLLAPSE_KEY) === "1") {
      setCollapsed(true);
    }
  }, []);

  // Close the mobile drawer on navigation.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapse() {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  // Editor renders full-screen, outside the shell (it brings its own chrome).
  if (isEditorRoute(pathname)) return <>{children}</>;

  return (
    <div className="flex min-h-dvh">
      <AppSidebar
        store={store}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onToggleSidebar={toggleCollapse} onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
