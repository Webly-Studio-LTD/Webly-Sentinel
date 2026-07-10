"use client";

import { useState } from "react";

export interface BrandFormValues {
  summary: string;
  positioning: string;
  audience: string;
  tone: string;
  focus_keywords: string; // comma-separated in the form
}

export default function BrandForm({
  siteId,
  initial,
}: {
  siteId: string;
  initial: BrandFormValues;
}) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof BrandFormValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    setSaved(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/brand`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          summary: values.summary,
          positioning: values.positioning,
          audience: values.audience,
          tone: values.tone,
          focus_keywords: values.focus_keywords
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean),
        }),
      });
      if (!res.ok) throw new Error((await res.json())?.error ?? "Save failed");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass =
    "mt-2 w-full rounded-md border border-ink/15 bg-white px-4 py-3 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper";
  const labelClass = "mt-6 block font-mono text-[11px] uppercase tracking-[0.25em] text-muted";

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl">
      <label htmlFor="summary" className={labelClass}>
        Brand summary
      </label>
      <textarea
        id="summary"
        rows={3}
        value={values.summary}
        onChange={(e) => set("summary", e.target.value)}
        className={fieldClass}
      />

      <label htmlFor="positioning" className={labelClass}>
        Positioning (one line)
      </label>
      <input
        id="positioning"
        type="text"
        value={values.positioning}
        onChange={(e) => set("positioning", e.target.value)}
        className={fieldClass}
      />

      <label htmlFor="audience" className={labelClass}>
        Audience
      </label>
      <textarea
        id="audience"
        rows={2}
        value={values.audience}
        onChange={(e) => set("audience", e.target.value)}
        className={fieldClass}
      />

      <label htmlFor="tone" className={labelClass}>
        Tone of voice
      </label>
      <input
        id="tone"
        type="text"
        placeholder="e.g. plain-spoken, confident, no jargon"
        value={values.tone}
        onChange={(e) => set("tone", e.target.value)}
        className={fieldClass}
      />

      <label htmlFor="focus_keywords" className={labelClass}>
        Focus keywords (comma-separated)
      </label>
      <input
        id="focus_keywords"
        type="text"
        value={values.focus_keywords}
        onChange={(e) => set("focus_keywords", e.target.value)}
        className={`${fieldClass} font-mono text-xs`}
      />

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
        {saved && <span className="font-mono text-xs text-good">saved</span>}
        {error && <span className="font-mono text-xs text-warn">{error}</span>}
      </div>
      <p className="mt-6 font-mono text-[10px] uppercase leading-relaxed tracking-[0.15em] text-muted">
        This profile is the source of truth all generation reads from — articles, meta rewrites,
        link copy.
      </p>
    </form>
  );
}
