"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentPropsWithoutRef } from "react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { NavItem } from "./nav-main";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function NavSecondary({
  items,
  ...props
}: { items: NavItem[] } & ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const pathname = usePathname();
  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map(({ href, label, icon: Icon }) => {
            const external = href.startsWith("http");
            return (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  asChild
                  size="sm"
                  isActive={!external && isActive(pathname, href)}
                >
                  {external ? (
                    <a href={href} target="_blank" rel="noreferrer">
                      <Icon />
                      <span>{label}</span>
                    </a>
                  ) : (
                    <Link href={href}>
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
