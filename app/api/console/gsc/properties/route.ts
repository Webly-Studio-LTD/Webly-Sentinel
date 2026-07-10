import { NextResponse } from "next/server";
import { listSites as listGscProperties } from "@/lib/gsc";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Properties the service account can see — candidates for connecting a site. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  try {
    return NextResponse.json({ properties: await listGscProperties() });
  } catch (err) {
    console.error("[console:gsc-properties]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list properties" },
      { status: 502 },
    );
  }
}
