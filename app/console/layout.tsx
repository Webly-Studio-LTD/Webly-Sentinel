"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MOCK_SITES } from "@/lib/mock-console";

const SECTIONS = [
  { slug: "dashboard", label: "Dashboard" },
  { slug: "teardown", label: "Teardown" },
  { slug: "content", label: "Content" },
  { slug: "approvals", label: "Approvals" },
  { slug: "site", label: "Your site" },
  { slug: "settings", label: "Settings" },
];

function RadarLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0"
      fill="none"
      stroke="#0AA6B8"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden
    >
      {/* radar arcs + sweep, à la tabler radar-2 */}
      <path d="M12 3 a9 9 0 0 1 9 9" />
      <path d="M12 7 a5 5 0 0 1 5 5" />
      <circle cx="12" cy="12" r="1" fill="#0AA6B8" stroke="none" />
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
          ? "border-signal bg-paper/5 text-signal"
          : "border-transparent text-paper/60 hover:text-paper"
      }`}
    >
      {children}
    </Link>
  );
}

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const match = pathname.match(/^\/console\/sites\/([^/]+)(?:\/([^/]+))?/);
  const siteId = match?.[1] ?? null;
  const section = match?.[2] ?? "dashboard";

  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[230px_1fr]">
      {/* ── Nav rail (top bar on mobile) ─────────────────────────────── */}
      <aside className="bg-panel text-paper md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <Link
          href="/console"
          className="flex items-center gap-2.5 px-5 py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <RadarLogo />
          <span className="font-display text-lg font-semibold tracking-tight">Sentinal</span>
        </Link>

        {siteId && (
          <div className="px-4 pb-3">
            <label htmlFor="site-switcher" className="sr-only">
              Current site
            </label>
            <select
              id="site-switcher"
              value={siteId}
              onChange={(e) => router.push(`/console/sites/${e.target.value}/${section}`)}
              className="w-full rounded-md border border-paper/15 bg-panel px-2 py-2 font-mono text-xs text-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              {MOCK_SITES.map((s) => (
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
          <p className="px-5 pb-5 font-mono text-[9px] uppercase tracking-[0.2em] text-paper/30">
            v3 · Phase 1 · mock data
          </p>
        </div>
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
