"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

export default function ConsoleLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    const { error: err } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    router.push("/console");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
          Sentinal console
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Operator sign in</h1>
        <label
          htmlFor="email"
          className="mt-8 block font-mono text-[11px] uppercase tracking-[0.25em] text-muted"
        >
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-md border border-ink/15 bg-white px-4 py-3 font-mono text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        />
        <label
          htmlFor="password"
          className="mt-4 block font-mono text-[11px] uppercase tracking-[0.25em] text-muted"
        >
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 w-full rounded-md border border-ink/15 bg-white px-4 py-3 font-mono text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
        {error && (
          <p role="alert" className="mt-3 font-mono text-xs text-warn">
            {error}
          </p>
        )}
        <p className="mt-6 font-mono text-[10px] uppercase leading-relaxed tracking-[0.15em] text-muted">
          Uses your Webly admin account (same Supabase project).
        </p>
      </form>
    </main>
  );
}
