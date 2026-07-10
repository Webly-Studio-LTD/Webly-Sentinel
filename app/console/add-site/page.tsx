"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddSite() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/console/sites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (res.status === 409 && data.siteId) {
        router.push(`/console/sites/${data.siteId}/dashboard`);
        return;
      }
      if (!res.ok) throw new Error(data?.error ?? "Add site failed");
      router.push(`/console/sites/${data.site.id}/teardown`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Add site failed");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Sentinal</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Add a site</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Sentinal scans the site, runs its competitive teardown, and seeds the brand profile —
          then it joins your sites index.
        </p>
      </header>

      <form onSubmit={handleSubmit}>
        <label
          htmlFor="url"
          className="block font-mono text-[11px] uppercase tracking-[0.25em] text-muted"
        >
          Site URL
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="url"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="clientsite.co.uk"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-md border border-ink/15 bg-white px-4 py-3 font-mono text-sm text-ink placeholder:text-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          />
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
          >
            {loading ? "Scanning…" : "Add & scan"}
          </button>
        </div>
        {loading && (
          <p className="mt-3 animate-pulse font-mono text-xs text-muted" role="status">
            ▸ running the first teardown — this can take up to 2 minutes…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 font-mono text-xs text-warn">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}
