"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { Blocks, Workflow, Gauge, BarChart3, LifeBuoy, BookOpen, LayoutDashboard } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { StoreInfo } from "@/lib/store-service";
import { NavMain, type NavItem } from "./nav-main";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";

const NAV_MAIN: NavItem[] = [
  { href: "/app", label: "Inicio", icon: LayoutDashboard, exact: true },
  { href: "/app/widgets", label: "Widgets", icon: Blocks },
  { href: "/app/metrics", label: "Métricas", icon: BarChart3 },
  { href: "/app/automations", label: "Automatizaciones", icon: Workflow },
];

const NAV_SECONDARY: NavItem[] = [
  { href: "/app/usage", label: "Uso & plan", icon: Gauge },
  { href: "https://www.tiendanube.com/ayuda", label: "Ayuda", icon: LifeBuoy },
  { href: "https://www.tiendanube.com", label: "Documentación", icon: BookOpen },
];

export function AppSidebar({
  store,
  ...props
}: { store: StoreInfo | null } & ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/app">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Blocks className="size-5" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">NubeWidgets</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Smart Widgets
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain items={NAV_MAIN} />
        <NavSecondary items={NAV_SECONDARY} className="mt-auto" />
      </SidebarContent>

      <SidebarFooter>
        <NavUser store={store} />
      </SidebarFooter>
    </Sidebar>
  );
}
