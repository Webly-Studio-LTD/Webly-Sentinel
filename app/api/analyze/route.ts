import { NextResponse } from "next/server";
import { saveTeardown } from "@/lib/db";
import { runTeardown, validateDomain } from "@/lib/teardown";
import type { Teardown } from "@/lib/types";

export const runtime = "nodejs"; // cheerio needs Node, not Edge
export const maxDuration = 60;

export async function POST(req: Request) {
  let domainInput: unknown;
  let clientIdInput: unknown;
  try {
    ({ domain: domainInput, clientId: clientIdInput } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof domainInput !== "string" || !domainInput.trim()) {
    return NextResponse.json({ error: "A domain is required" }, { status: 400 });
  }

  // Optional: the Webly site passes the purchasing customer's profile id
  const clientId =
    typeof clientIdInput === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientIdInput)
      ? clientIdInput
      : undefined;

  try {
    validateDomain(domainInput);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid domain" },
      { status: 400 },
    );
  }

  try {
    const teardown: Teardown = await runTeardown(domainInput);

    // Persist when storage is configured; a save failure never fails the scan.
    let id: string | null = null;
    try {
      id = await saveTeardown(teardown, clientId);
    } catch (err) {
      console.error("[analyze] save failed:", err);
    }

    return NextResponse.json({ ...teardown, id });
  } catch (err) {
    console.error("[analyze]", err);
    const message = err instanceof Error ? err.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
