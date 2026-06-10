import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@nube/observability";
import { env } from "@/lib/env";
import { consumeOauthState, provisionStoreFromCode } from "@/lib/provisioning";
import { setStoreSession } from "@/lib/session";

export const runtime = "nodejs";

const log = logger.child({ component: "oauth.callback" });

/**
 * OAuth redirect target. Two legitimate entry paths:
 *  - We initiated the flow → `state` is present and MUST validate (CSRF/replay guard).
 *  - Merchant installed from the Tiendanube App Store → no `state`; allowed, logged.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code) {
    log.warn("callback without code");
    return NextResponse.redirect(new URL("/?install=error", env.appUrl()));
  }

  if (state) {
    const ok = await consumeOauthState(state);
    if (!ok) {
      log.warn("callback with invalid/replayed state");
      return NextResponse.redirect(new URL("/?install=error", env.appUrl()));
    }
  } else {
    log.info("callback without state (Tiendanube-initiated install)");
  }

  try {
    const { storeId } = await provisionStoreFromCode(code);
    await setStoreSession(storeId);
    return NextResponse.redirect(new URL("/?install=ok", env.appUrl()));
  } catch (err) {
    log.error("provisioning failed", { err });
    return NextResponse.redirect(new URL("/?install=error", env.appUrl()));
  }
}
