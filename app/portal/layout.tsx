"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

const SECTIONS = [
  { slug: "dashboard", label: "Overview" },
  { slug: "tasks", label: "Tasks" },
  { slug: "performance", label: "Speed" },
  { slug: "tech-audit", label: "Audit" },
  { slug: "ai-visibility", label: "AI Search" },
  { slug: "teardown", label: "Sentinal report" },
  { slug: "approvals", label: "Changes" },
];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/portal/login";
  const match = pathname.match(/^\/portal\/sites\/([^/]+)(?:\/([^/]+))?/);
  const siteId = match?.[1] ?? null;
  const section = match?.[2] ?? "dashboard";

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    router.push("/portal/login");
    router.refresh();
  }

  if (isLogin) return <>{children}</>;

  return (
    <div className="theme-webly min-h-screen bg-paper font-body text-ink">
      {/* Top bar — client portal is simpler than the operator rail */}
      <header className="border-b border-hairline bg-panel">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-8">
          <Link href="/portal" className="flex items-center gap-2.5">
            <span className="font-display text-lg font-semibold italic tracking-tight text-ink">
              Webly
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-signal">
              Sentinal
            </span>
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink"
          >
            Sign out
          </button>
        </div>
        {siteId && (
          <nav
            aria-label="Portal"
            className="mx-auto flex max-w-4xl gap-1 px-2 sm:px-6"
          >
            {SECTIONS.map((s) => (
              <Link
                key={s.slug}
                href={`/portal/sites/${siteId}/${s.slug}`}
                aria-current={section === s.slug ? "page" : undefined}
                className={`border-b-2 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors ${
                  section === s.slug
                    ? "border-signal text-signal"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <div>{children}</div>
    </div>
  );
}
