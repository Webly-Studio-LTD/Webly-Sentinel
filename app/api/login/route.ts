import { NextResponse } from "next/server";
import { SESSION_COOKIE, safeEqual, sessionToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const password = process.env.SENTINAL_ADMIN_PASSWORD;
  if (!password) {
    return NextResponse.json({ error: "Auth is not configured" }, { status: 503 });
  }

  let supplied: unknown;
  try {
    ({ password: supplied } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof supplied !== "string" || !safeEqual(supplied, password)) {
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }

  const token = await sessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}
