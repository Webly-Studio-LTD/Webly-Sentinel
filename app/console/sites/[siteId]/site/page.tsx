import BrandForm from "@/components/console/BrandForm";
import { getBrand } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function YourSiteSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const brand = await getBrand(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Your site</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          The brand-voice profile, seeded from the teardown — edit anything that reads wrong.
        </p>
      </header>

      <BrandForm
        siteId={site.id}
        initial={{
          summary: brand?.summary ?? "",
          positioning: brand?.positioning ?? "",
          audience: brand?.audience ?? "",
          tone: brand?.tone ?? "",
          focus_keywords: (brand?.focus_keywords ?? []).join(", "),
        }}
      />
    </main>
  );
}
