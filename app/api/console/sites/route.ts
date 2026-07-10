import { NextResponse } from "next/server";
import {
  createSite,
  insertIssues,
  listSitesFor,
  saveSiteTeardown,
  upsertBrand,
} from "@/lib/console-db";
import { runTeardown, validateDomain } from "@/lib/teardown";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  return NextResponse.json({ sites: await listSitesFor(user.id) });
}

/** Add-site flow: create the site, run the first teardown, seed brand + issues. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  let urlInput: unknown;
  try {
    ({ url: urlInput } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (typeof urlInput !== "string" || !urlInput.trim()) {
    return NextResponse.json({ error: "A site URL is required" }, { status: 400 });
  }

  let domain: string;
  try {
    domain = validateDomain(urlInput);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid domain" },
      { status: 400 },
    );
  }

  const existing = (await listSitesFor(user.id)).find((s) => s.url === domain);
  if (existing) {
    return NextResponse.json(
      { error: `${domain} is already in your sites`, siteId: existing.id },
      { status: 409 },
    );
  }

  try {
    const teardown = await runTeardown(domain);
    const site = await createSite(user.id, domain);
    await saveSiteTeardown(site.id, teardown);
    await upsertBrand(site.id, {
      summary: teardown.brandSummary,
      positioning: teardown.positioning,
      audience: teardown.audience,
      focus_keywords: teardown.keywordGaps.slice(0, 6).map((k) => k.keyword),
    });
    await insertIssues(
      site.id,
      teardown.quickWins.map((w) => ({ type: "on_page", severity: "medium", detail: w })),
    );
    return NextResponse.json({ site });
  } catch (err) {
    console.error("[console:add-site]", err);
    const message = err instanceof Error ? err.message : "Add site failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
