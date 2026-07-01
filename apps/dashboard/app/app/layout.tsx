import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getStoreSession } from "@/lib/session";
import { getStoreInfo } from "@/lib/store-service";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const storeId = await getStoreSession();
  if (!storeId) redirect("/");
  const store = await getStoreInfo(storeId);

  return <AppShell store={store}>{children}</AppShell>;
}
