import { NextResponse } from "next/server";
import { getSiteFor, saveSiteTeardown, upsertBrand } from "@/lib/console-db";
import { runTeardown } from "@/lib/teardown";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Re-run the teardown for a site the operator owns. */
export async function POST(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  try {
    const teardown = await runTeardown(site.url);
    const id = await saveSiteTeardown(site.id, teardown);
    // Refresh the brand seed but keep it light — the operator can edit in Your site
    await upsertBrand(site.id, {
      summary: teardown.brandSummary,
      positioning: teardown.positioning,
      audience: teardown.audience,
    });
    return NextResponse.json({ id });
  } catch (err) {
    console.error("[console:teardown]", err);
    const message = err instanceof Error ? err.message : "Teardown failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
