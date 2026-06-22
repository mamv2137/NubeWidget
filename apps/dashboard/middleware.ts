import { type NextRequest, NextResponse } from "next/server";

const COOKIE = "nw_store";

/**
 * Verify the nw_store cookie using the Web Crypto API (available in Edge runtime).
 * Mirrors the HMAC-SHA256 signing logic from `src/lib/session.ts`.
 */
async function verifySession(raw: string): Promise<boolean> {
  const key = process.env.TOKEN_ENCRYPTION_KEY;
  if (!key) return false;

  const dot = raw.lastIndexOf(".");
  if (dot < 0) return false;

  const value = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);

  try {
    const enc = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      enc.encode(key),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    // Decode the base64url signature produced by session.ts
    const padded = sig.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded);
    const sigBytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));

    return crypto.subtle.verify("HMAC", cryptoKey, sigBytes, enc.encode(value));
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  // In development the server falls back to the dev-mock store, so skip the
  // cookie check to avoid blocking local iteration. Production always enforces.
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.DEV_MOCK_STORE !== "false"
  ) {
    return NextResponse.next();
  }

  const cookie = req.cookies.get(COOKIE)?.value;
  const valid = cookie ? await verifySession(cookie) : false;

  if (!valid) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Protect all (app) routes. Route-group parentheses are not part of the URL.
  matcher: ["/blocks/:path*", "/automations/:path*", "/usage", "/metrics"],
};
