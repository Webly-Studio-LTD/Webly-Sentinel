import { NextResponse } from "next/server";
import { getSiteFor, upsertBrand } from "@/lib/console-db";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function PATCH(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 4000) : undefined);
  const keywords = Array.isArray(body.focus_keywords)
    ? body.focus_keywords.filter((k): k is string => typeof k === "string").slice(0, 20)
    : undefined;

  try {
    await upsertBrand(site.id, {
      summary: str(body.summary),
      positioning: str(body.positioning),
      audience: str(body.audience),
      tone: str(body.tone),
      ...(keywords ? { focus_keywords: keywords } : {}),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[console:brand]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Save failed" },
      { status: 502 },
    );
  }
}
