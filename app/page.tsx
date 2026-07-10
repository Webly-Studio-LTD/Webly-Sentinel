"use client";

import { useState } from "react";
import Link from "next/link";
import ScanForm from "@/components/ScanForm";
import ReportView from "@/components/ReportView";
import PrintButton from "@/components/PrintButton";
import type { Teardown } from "@/lib/types";

interface ScanError {
  headline: string;
  detail?: string;
}

/** Translate raw pipeline errors into interface-voice copy. */
function friendlyError(raw: string): ScanError {
  const r = raw.toLowerCase();
  if (r.includes("credit balance is too low")) {
    return {
      headline:
        "The Anthropic account is out of API credits — top up under Plans & Billing in the Console, then scan again.",
      detail: raw,
    };
  }
  if (r.includes("anthropic_api_key is not set")) {
    return { headline: "No API key configured — add ANTHROPIC_API_KEY to .env.local." };
  }
  if (r.includes("api 401") || r.includes("authentication")) {
    return {
      headline: "The API key was rejected — check ANTHROPIC_API_KEY in .env.local.",
      detail: raw,
    };
  }
  if (r.includes("api 429") || r.includes("api 529") || r.includes("overloaded")) {
    return { headline: "Anthropic is busy right now — give it a minute and scan again.", detail: raw };
  }
  if (
    r.includes("malformed json") ||
    r.includes("did not return json") ||
    r.includes("is missing") ||
    r.includes("truncated")
  ) {
    return {
      headline: "The analysis came back malformed — this happens occasionally; run the scan again.",
      detail: raw,
    };
  }
  if (r.includes("claude cli")) {
    return {
      headline: "The local Claude CLI failed — check it's installed and signed in.",
      detail: raw,
    };
  }
  if (r.includes("failed to fetch")) {
    return { headline: "Couldn't reach the Sentinal server — is `npm run dev` still running?" };
  }
  if (r.includes("doesn't look like a domain")) {
    return { headline: raw };
  }
  return { headline: "Scan failed — run it again. If it keeps failing, the detail below says why.", detail: raw };
}

export default function Home() {
  const [teardown, setTeardown] = useState<Teardown | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ScanError | null>(null);

  async function handleScan(domain: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Analysis failed");
      setTeardown(data as Teardown);
      setGeneratedAt(
        new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      );
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : "Analysis failed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 print:max-w-none print:p-0">
      <header className="mb-8 flex items-start justify-between gap-4 print:hidden">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Webly / Sentinal
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            Site-intelligence teardown
          </h1>
          <p className="mt-2 max-w-lg text-sm text-muted">
            Point Sentinal at a domain and get a competitive SEO readout — competitors, keyword
            gaps, content opportunities, and quick wins.
          </p>
        </div>
        <nav className="flex shrink-0 gap-4">
          <Link
            href="/dashboard"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink"
          >
            Reports
          </Link>
          <Link
            href="/search"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink"
          >
            Search
          </Link>
        </nav>
      </header>

      <div className="print:hidden">
        <ScanForm onScan={handleScan} loading={loading} />
      </div>

      <div className="mt-10 print:mt-0">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-warn/50 bg-warn/5 px-4 py-3 print:hidden"
          >
            <p className="font-mono text-xs text-ink">
              <span className="mr-3 uppercase tracking-[0.2em] text-warn">Scan failed</span>
              {error.headline}
            </p>
            {error.detail && (
              <p className="mt-2 break-all font-mono text-[10px] leading-relaxed text-muted">
                {error.detail}
              </p>
            )}
          </div>
        )}

        {!error && !teardown && !loading && (
          <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center print:hidden">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
              No target acquired
            </p>
            <p className="mt-2 text-sm text-muted">
              Enter a domain above to generate a teardown report.
            </p>
          </div>
        )}

        {teardown && !error && (
          <>
            <div className="mb-3 flex justify-end print:hidden">
              <PrintButton />
            </div>
            <ReportView teardown={teardown} generatedAt={generatedAt} />
          </>
        )}
      </div>
    </main>
  );
}
