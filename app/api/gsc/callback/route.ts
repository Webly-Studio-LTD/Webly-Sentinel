import { NextResponse } from "next/server";
import { exchangeCode } from "@/lib/gsc";
import { saveRefreshToken } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const back = new URL("/search", url.origin);

  if (!code) {
    back.searchParams.set("gsc_error", url.searchParams.get("error") ?? "no_code");
    return NextResponse.redirect(back);
  }

  try {
    const refreshToken = await exchangeCode(code);
    if (!refreshToken) {
      // Happens if consent was previously granted without prompt=consent
      back.searchParams.set("gsc_error", "no_refresh_token");
      return NextResponse.redirect(back);
    }
    await saveRefreshToken(refreshToken);
    return NextResponse.redirect(back);
  } catch (err) {
    console.error("[gsc:callback]", err);
    back.searchParams.set("gsc_error", "exchange_failed");
    return NextResponse.redirect(back);
  }
}
