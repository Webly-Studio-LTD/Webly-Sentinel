import { NextResponse } from "next/server";
import { isDbConfigured, listTeardowns } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json({ configured: false, teardowns: [] });
  }
  try {
    const teardowns = await listTeardowns();
    return NextResponse.json({ configured: true, teardowns });
  } catch (err) {
    console.error("[teardowns]", err);
    const message = err instanceof Error ? err.message : "Failed to list teardowns";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
