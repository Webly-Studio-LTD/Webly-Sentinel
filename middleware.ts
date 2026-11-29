import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SESSION_COOKIE, safeEqual, sessionToken } from "@/lib/auth";

// Two auth perimeters:
//
//  /console/**, /api/console/**  → Supabase auth (the operator account).
//  everything else               → the standalone Sentinel gate:
//      1. session cookie from /api/login (SENTINEL_ADMIN_PASSWORD)
//      2. x-sentinel-key header (server-to-server, e.g. the Webly site)
//  /api/plugin/** → its own per-site plugin token, checked in the route.

const PUBLIC_PATHS = new Set(["/login", "/api/login", "/console/login", "/portal/login"]);

/** Require a signed-in Supabase user; redirect to `loginPath` otherwise. */
async function requireSupabaseUser(req: NextRequest, loginPath: string): Promise<NextResponse> {
  const res = NextResponse.next({ request: req });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) =>
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
      },
    },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) return res;

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const login = req.nextUrl.clone();
  login.pathname = loginPath;
  login.search = "";
  return NextResponse.redirect(login);
}

async function consoleAuth(req: NextRequest): Promise<NextResponse> {
  // Local-dev bypass — mirrors devOperatorId() in lib/supabase/server.ts
  if (process.env.NODE_ENV !== "production" && process.env.SENTINEL_DEV_OPERATOR_ID) {
    return NextResponse.next();
  }
  return requireSupabaseUser(req, "/console/login");
}

/**
 * The client portal is switched off (29 Nov 2026, founders' call): its sign-ins
 * and client access lived in the Supabase project Sentinel has left. Its code
 * is still here; delete this check to bring it back once it has a new home.
 */
const PORTAL_OFF = true;

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PORTAL_OFF && (pathname === "/portal" || pathname.startsWith("/portal/") || pathname.startsWith("/api/portal"))) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "The client portal is switched off" }, { status: 404 });
    return new NextResponse("The Sentinel client portal is switched off. Please contact Webly Studio.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  // Plugin channel authenticates per-site inside the route handlers
  if (pathname.startsWith("/api/plugin/")) return NextResponse.next();

  // Cron authenticates itself via CRON_SECRET inside the route handler
  if (pathname.startsWith("/api/cron/")) return NextResponse.next();

  // Public free-teardown widget (embedded on the Web-ly marketing site).
  // Unauthenticated by design; the route rate-limits and validates itself.
  if (pathname.startsWith("/api/free-teardown")) return NextResponse.next();

  if (pathname.startsWith("/console") || pathname.startsWith("/api/console")) {
    return consoleAuth(req);
  }

  // Client portal — any signed-in Supabase user; per-site access checked in routes
  if (pathname.startsWith("/portal") || pathname.startsWith("/api/portal")) {
    // Same local-dev bypass as the console (acts as SENTINEL_DEV_OPERATOR_ID)
    if (process.env.NODE_ENV !== "production" && process.env.SENTINEL_DEV_OPERATOR_ID) {
      return NextResponse.next();
    }
    return requireSupabaseUser(req, "/portal/login");
  }

  const expected = await sessionToken();
  if (!expected) return NextResponse.next(); // standalone auth not configured — open (dev)

  const apiKey = process.env.SENTINEL_API_KEY;
  const headerKey = req.headers.get("x-sentinel-key");
  if (apiKey && headerKey && safeEqual(headerKey, apiKey)) {
    return NextResponse.next();
  }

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
  matcher: ["/((?!_next/|favicon.ico|.*\\.(?:png|jpg|svg|ico|webp)$).*)"],
};
