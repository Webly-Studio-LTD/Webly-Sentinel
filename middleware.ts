import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, safeEqual, sessionToken } from "@/lib/auth";

// Everything is gated except the login flow. Two ways in:
//   1. Browser session cookie (set by /api/login with SENTINAL_ADMIN_PASSWORD)
//   2. x-sentinal-key header matching SENTINAL_API_KEY (server-to-server, e.g.
//      the Webly site triggering a scan at checkout)
// If SENTINAL_ADMIN_PASSWORD is unset (bare local dev), the gate is open.

const PUBLIC_PATHS = new Set(["/login", "/api/login"]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const expected = await sessionToken();
  if (!expected) return NextResponse.next(); // auth not configured — open (dev)

  // Machine access for the Webly site
  const apiKey = process.env.SENTINAL_API_KEY;
  const headerKey = req.headers.get("x-sentinal-key");
  if (apiKey && headerKey && safeEqual(headerKey, apiKey)) {
    return NextResponse.next();
  }

  // Browser session
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie && safeEqual(cookie, expected)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const login = req.nextUrl.clone();
  login.pathname = "/login";
  login.search = pathname === "/" ? "" : `?from=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(login);
}

export const config = {
  // Gate everything except Next internals and static assets
  matcher: ["/((?!_next/|favicon.ico|.*\\.(?:png|jpg|svg|ico|webp)$).*)"],
};
