"use client";

import { useEffect, useState } from "react";

interface Client {
  id: string;
  email: string | null;
  granted_at: string;
}

export default function ClientAccess({ siteId }: { siteId: string }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/console/sites/${siteId}/clients`)
      .then((r) => r.json())
      .then((d) => setClients(d.clients ?? []))
      .catch(() => {});
  }, [siteId]);

  async function grant(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/clients`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Grant failed");
      setClients(data.clients ?? []);
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Grant failed");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(accessId: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/clients?accessId=${accessId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) setClients(data.clients ?? []);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-lg border border-hairline bg-card px-5 py-5 shadow-sm">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">Client portal access</h2>
      <p className="mt-2 text-sm text-muted">
        Grant the client access to their own portal (dashboard, report, and the auto-approve
        switch) using their Webly account email.
      </p>

      <form onSubmit={grant} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="client@theirbusiness.com"
          className="w-full rounded-md border border-ink/15 bg-card px-3 py-2.5 font-mono text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
        />
        <button
          type="submit"
          disabled={busy}
          className="shrink-0 rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel disabled:opacity-50"
        >
          Grant access
        </button>
      </form>
      {error && <p className="mt-2 font-mono text-xs text-warn">{error}</p>}

      {clients.length > 0 && (
        <ul className="mt-4 divide-y divide-hairline">
          {clients.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-4 py-2.5">
              <span className="font-mono text-xs text-ink">{c.email ?? c.id}</span>
              <button
                type="button"
                onClick={() => revoke(c.id)}
                disabled={busy}
                className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted transition-colors hover:text-warn disabled:opacity-50"
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
