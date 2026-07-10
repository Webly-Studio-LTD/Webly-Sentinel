import { NextResponse } from "next/server";
import { authUrl } from "@/lib/gsc";

export const runtime = "nodejs";

// OAuth consent kickoff — only used in the OAuth fallback mode.
// Service-account mode needs no consent flow at all.
export async function GET() {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.json(
      {
        error:
          "OAuth is not configured (and not needed in service-account mode) — set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to use the consent flow",
      },
      { status: 503 },
    );
  }
  return NextResponse.redirect(authUrl());
}
