import { NextResponse } from "next/server";
import { authUrl, isGscConfigured } from "@/lib/gsc";

export const runtime = "nodejs";

export async function GET() {
  if (!isGscConfigured()) {
    return NextResponse.json(
      { error: "GSC is not configured — set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GSC_SITE_URL in .env.local" },
      { status: 503 },
    );
  }
  return NextResponse.redirect(authUrl());
}
