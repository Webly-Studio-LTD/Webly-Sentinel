import SectionStub from "@/components/console/SectionStub";

export default function TeardownSection({ params }: { params: { siteId: string } }) {
  return (
    <SectionStub
      siteId={params.siteId}
      title="Teardown"
      description="The estimated competitive report — competitors, keyword gaps, content ideas, opportunity score. Wired to the real teardown pipeline in Phase 2 (it already runs standalone)."
      phase="Phase 2"
    />
  );
}
