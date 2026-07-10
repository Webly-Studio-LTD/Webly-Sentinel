import { notFound } from "next/navigation";
import { getMockSite } from "@/lib/mock-console";

interface SectionStubProps {
  siteId: string;
  title: string;
  description: string;
  phase: string; // which build phase delivers this section
}

export default function SectionStub({ siteId, title, description, phase }: SectionStubProps) {
  const site = getMockSite(siteId);
  if (!site) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">{title}</h1>
      </header>
      <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
          Arrives in {phase}
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      </div>
    </main>
  );
}
