import { NextResponse } from "next/server";
import { buildAuthorizeUrl } from "@nube/tiendanube";
import { env } from "@/lib/env";
import { createOauthState } from "@/lib/provisioning";

export const runtime = "nodejs";

/**
 * Begin the OAuth flow we initiate (e.g. from a "Connect your store" button).
 * Generates a single-use CSRF state, then redirects to Tiendanube's authorize page.
 */
export async function GET() {
  const state = await createOauthState();
  return NextResponse.redirect(buildAuthorizeUrl(env.tiendanubeAppId(), state));
}
