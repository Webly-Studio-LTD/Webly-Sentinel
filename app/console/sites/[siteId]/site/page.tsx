import SectionStub from "@/components/console/SectionStub";

export default function YourSiteSection({ params }: { params: { siteId: string } }) {
  return (
    <SectionStub
      siteId={params.siteId}
      title="Your site"
      description="The editable brand-voice profile (summary, positioning, audience, tone, focus keywords) and connections — the source of truth all generation reads from. Phase 2."
      phase="Phase 2"
    />
  );
}
