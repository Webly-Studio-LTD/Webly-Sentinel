import SectionStub from "@/components/console/SectionStub";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ContentSection({ params }: { params: { siteId: string } }) {
  const { site } = await requireSite(params.siteId);
  return (
    <SectionStub
      siteUrl={site.url}
      title="Content"
      description="Article drafts and the content library, written in this site's brand voice. Lands in Phase 6."
      phase="Phase 6"
    />
  );
}
