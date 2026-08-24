// Public, unauthenticated endpoint for the free-audit widget on the Web-ly
// marketing site. It captures the visitor's domain (+ optional email) as a lead
// in Supabase — the core requirement — then runs a teardown when it can and
// returns a safe summary. Middleware lets this path through unauthenticated;
// abuse is contained here via CORS allow-listing, per-IP and per-domain limits,
// and the SSRF guard in validateDomain.

import { NextResponse } from "next/server";
import { insertLead, leadCountForDomainSince, linkLeadTeardown, saveTeardown } from "@/lib/db";
import { notifyBeaconEnquiry } from "@/lib/beacon";
import { runTeardown, validateDomain } from "@/lib/teardown";
import type { Teardown } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_ORIGINS = new Set([
  "https://web-ly.co.uk",
  "https://www.web-ly.co.uk",
  "http://localhost:8790", // local preview of the Web-ly static site
  "http://localhost:3000",
]);

function corsHeaders(origin: string | null): Record<string, string> {
  const allow = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://www.web-ly.co.uk";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req.headers.get("origin")) });
}

// Best-effort per-IP limiter. In serverless this is per-warm-instance only, so
// it's a speed bump, not a wall — the per-domain Supabase check is the real one.
const HITS = new Map<string, number[]>();
const IP_WINDOW_MS = 60 * 60 * 1000;
const IP_MAX = 8;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (HITS.get(ip) ?? []).filter((t) => now - t < IP_WINDOW_MS);
  recent.push(now);
  HITS.set(ip, recent);
  return recent.length > IP_MAX;
}

export async function POST(req: Request) {
  const headers = corsHeaders(req.headers.get("origin"));
  const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) {
    return json({ error: "Too many requests — please try again shortly." }, 429);
  }

  let domainInput: unknown;
  let emailInput: unknown;
  try {
    ({ domain: domainInput, email: emailInput } = await req.json());
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }
  if (typeof domainInput !== "string" || !domainInput.trim()) {
    return json({ error: "Please enter your website address." }, 400);
  }
  const email =
    typeof emailInput === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailInput.trim())
      ? emailInput.trim().slice(0, 200)
      : null;

  let domain: string;
  try {
    domain = validateDomain(domainInput);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "That doesn't look like a website address." }, 400);
  }

  // Per-domain abuse guard: block a domain being hammered, but let a genuine
  // single request through.
  const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  try {
    if ((await leadCountForDomainSince(domain, twoMinAgo)) >= 3) {
      return json({ error: "This site was just audited — please try again in a few minutes." }, 429);
    }
  } catch {
    /* non-fatal */
  }

  // Always capture the lead first — this is the guaranteed outcome even if the
  // teardown can't run (e.g. no API credits on prod).
  let leadId: string | null = null;
  try {
    leadId = await insertLead({ domain, email, source: "web-ly-free-audit" });
  } catch (err) {
    console.error("[free-teardown] lead save failed:", err);
  }
  await notifyBeaconEnquiry({ domain, email });

  try {
    const teardown: Teardown = await runTeardown(domain);

    try {
      const teardownId = await saveTeardown(teardown);
      if (teardownId && leadId) await linkLeadTeardown(leadId, teardownId);
    } catch (err) {
      console.error("[free-teardown] teardown save failed:", err);
    }

    // Return only a safe, presentational subset — never internal fields.
    return json({
      ok: true,
      captured: true,
      domain: teardown.domain,
      opportunityScore: teardown.opportunityScore,
      estMonthlyTrafficUplift: teardown.estMonthlyTrafficUplift,
      brandSummary: teardown.brandSummary,
      quickWins: (teardown.quickWins ?? []).slice(0, 4),
      competitors: (teardown.competitors ?? [])
        .slice(0, 3)
        .map((c) => ({ name: c.name, threat: c.threat })),
      fetchFailed: teardown.fetchFailed ?? false,
    });
  } catch (err) {
    console.error("[free-teardown] teardown failed:", err);
    // The lead is captured; tell the visitor their report is on the way.
    return json({
      ok: true,
      captured: Boolean(leadId),
      queued: true,
      message: "Thanks! We've got your site and we'll send your full SEO teardown shortly.",
    });
  }
}
