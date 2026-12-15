import Link from "next/link";
import { notFound } from "next/navigation";
import ReportView from "@/components/ReportView";
import PrintButton from "@/components/PrintButton";
import { getTeardown, isDbConfigured } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ReportPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!isDbConfigured()) notFound();

  const row = await getTeardown(params.id).catch(() => null);
  if (!row) notFound();

  const generatedAt = new Date(row.created_at).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 print:max-w-none print:p-0">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <Link
          href="/dashboard"
          className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink"
        >
          ← Dashboard
        </Link>
        <PrintButton />
      </div>
      <ReportView teardown={row.report} generatedAt={generatedAt} />
    </main>
  );
}
