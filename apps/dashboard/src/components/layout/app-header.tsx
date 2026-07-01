"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const LABELS: Record<string, string> = {
  app: "Inicio",
  widgets: "Widgets",
  new: "Nuevo widget",
  automations: "Automatizaciones",
  usage: "Uso & plan",
  metrics: "Métricas",
};

function label(segment: string): string {
  return LABELS[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1);
}

interface Crumb {
  label: string;
  href?: string;
}

function crumbsFromPath(pathname: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  return segments.map((seg, i) => {
    const isLast = i === segments.length - 1;
    const href = "/" + segments.slice(0, i + 1).join("/");
    // The widget editor segment is a raw UUID — show a friendly label instead.
    const text = segments[i - 1] === "widgets" && seg !== "new" ? "Editar" : label(seg);
    return { label: text, href: isLast ? undefined : href };
  });
}

export function AppBreadcrumb() {
  const pathname = usePathname();
  const crumbs = crumbsFromPath(pathname);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {c.href ? (
                <BreadcrumbLink asChild>
                  <Link href={c.href}>{c.label}</Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{c.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
