import SectionStub from "@/components/console/SectionStub";

export default function ContentSection({ params }: { params: { siteId: string } }) {
  return (
    <SectionStub
      siteId={params.siteId}
      title="Content"
      description="Article drafts and the content library, written in this site's brand voice. Generation exists in the standalone tool today; it lands here in Phase 6."
      phase="Phase 6"
    />
  );
}
