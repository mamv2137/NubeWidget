import { redirect } from "next/navigation";
import { clearStoreSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  await clearStoreSession();
  redirect("/");
}
