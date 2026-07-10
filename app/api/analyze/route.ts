import { NextResponse } from "next/server";
import { callClaude } from "@/lib/anthropic";
import { callClaudeCli } from "@/lib/claude-cli";
import { saveTeardown } from "@/lib/db";
import { buildPrompt } from "@/lib/prompt";
import { fetchSite, normalizeDomain } from "@/lib/scrape";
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

  // Optional: the Webly site passes the purchasing customer's profile id
  const clientId =
    typeof clientIdInput === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientIdInput)
      ? clientIdInput
      : undefined;

  if (typeof domainInput !== "string" || !domainInput.trim()) {
    return NextResponse.json({ error: "A domain is required" }, { status: 400 });
  }

  const domain = normalizeDomain(domainInput);
  if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(domain)) {
    return NextResponse.json(
      { error: `"${domainInput}" doesn't look like a domain` },
      { status: 400 },
    );
  }

  try {
    const signals = await fetchSite(domain);
    const { system, user } = buildPrompt(domain, signals);
    // USE_CLAUDE_CLI=1 → dev-only local fallback via the Claude Code CLI
    // (subscription-billed, local machine only). Production always uses the API.
    const raw =
      process.env.USE_CLAUDE_CLI === "1"
        ? await callClaudeCli(system, user)
        : await callClaude(system, user);
    const parsed = parseTeardown(raw);

    const teardown: Teardown = {
      ...parsed,
      domain,
      ...(signals === null ? { fetchFailed: true } : {}),
    };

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

/** Parse the model reply defensively: strip fences, slice to the outer object. */
function parseTeardown(raw: string): Omit<Teardown, "domain" | "fetchFailed"> {
  let text = raw.trim();

  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenced) text = fenced[1].trim();

  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("Model did not return JSON");
    text = text.slice(start, end + 1);
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Model returned malformed JSON — try again");
  }

  for (const key of ["competitors", "keywordGaps", "contentIdeas", "quickWins"]) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Model reply is missing "${key}" — try again`);
    }
  }
  if (typeof data.opportunityScore !== "number") {
    throw new Error('Model reply is missing "opportunityScore" — try again');
  }

  return data as unknown as Omit<Teardown, "domain" | "fetchFailed">;
}
