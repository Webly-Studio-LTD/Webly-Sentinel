"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

const SECTIONS = [
  { slug: "dashboard", label: "Dashboard" },
  { slug: "tasks", label: "Tasks" },
  { slug: "performance", label: "Performance" },
  { slug: "tech-audit", label: "Audit" },
  { slug: "ai-visibility", label: "AI Search" },
  { slug: "teardown", label: "Teardown" },
  { slug: "content", label: "Content" },
  { slug: "approvals", label: "Approvals" },
  { slug: "site", label: "Your site" },
  { slug: "settings", label: "Settings" },
];

interface NavSite {
  id: string;
  url: string;
}

function RadarLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0"
      fill="none"
      stroke="rgb(var(--c-signal))"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M12 3 a9 9 0 0 1 9 9" />
      <path d="M12 7 a5 5 0 0 1 5 5" />
      <circle cx="12" cy="12" r="1" fill="rgb(var(--c-signal))" stroke="none" />
      <path d="M12 12 L18.4 5.6" />
      <path d="M3 12 a9 9 0 0 0 9 9 a9 9 0 0 0 9 -9" opacity="0.35" />
    </svg>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-md border-l-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
        active
          ? "border-signal bg-ink/5 text-signal"
          : "border-transparent text-ink/60 hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sites, setSites] = useState<NavSite[]>([]);

  const isLogin = pathname === "/console/login";
  const match = pathname.match(/^\/console\/sites\/([^/]+)(?:\/([^/]+))?/);
  const siteId = match?.[1] ?? null;
  const section = match?.[2] ?? "dashboard";

  useEffect(() => {
    if (isLogin) return;
    fetch("/api/console/sites")
      .then((r) => (r.ok ? r.json() : { sites: [] }))
      .then((d) => setSites((d.sites ?? []).map((s: NavSite) => ({ id: s.id, url: s.url }))))
      .catch(() => {});
  }, [isLogin, pathname]);

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    router.push("/console/login");
    router.refresh();
  }

  if (isLogin) return <>{children}</>;

  return (
    <div className="theme-webly min-h-screen bg-paper font-body text-ink md:grid md:grid-cols-[230px_1fr]">
      {/* ── Nav rail (top bar on mobile) ─────────────────────────────── */}
      <aside className="bg-panel text-ink md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <Link
          href="/console"
          className="flex items-center gap-2.5 px-5 py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <RadarLogo />
          <span className="font-display text-xl font-semibold italic tracking-tight">Sentinel</span>
        </Link>

        {siteId && sites.length > 0 && (
          <div className="px-4 pb-3">
            <label htmlFor="site-switcher" className="sr-only">
              Current site
            </label>
            <select
              id="site-switcher"
              value={siteId}
              onChange={(e) => router.push(`/console/sites/${e.target.value}/${section}`)}
              className="w-full rounded-md border border-ink/15 bg-panel px-2 py-2 font-mono text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.url}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav
          aria-label="Console"
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible"
        >
          <NavLink href="/console" active={pathname === "/console"}>
            Sites
          </NavLink>
          {siteId &&
            SECTIONS.map((s) => (
              <NavLink
                key={s.slug}
                href={`/console/sites/${siteId}/${s.slug}`}
                active={section === s.slug}
              >
                {s.label}
              </NavLink>
            ))}
        </nav>

        <div className="hidden md:mt-auto md:block">
          <button
            type="button"
            onClick={signOut}
            className="mx-3 mb-3 rounded-md px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.18em] text-ink/40 transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
