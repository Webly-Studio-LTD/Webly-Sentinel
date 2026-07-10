import { NextResponse } from "next/server";
import { deleteTeardown, isDbConfigured } from "@/lib/db";

export const runtime = "nodejs";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Storage is not configured" }, { status: 503 });
  }
  try {
    await deleteTeardown(params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[teardowns:delete]", err);
    const message = err instanceof Error ? err.message : "Failed to delete teardown";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
