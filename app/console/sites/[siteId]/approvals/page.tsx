import SectionStub from "@/components/console/SectionStub";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ApprovalsSection({ params }: { params: { siteId: string } }) {
  const { site } = await requireSite(params.siteId);
  return (
    <SectionStub
      siteUrl={site.url}
      title="Approvals"
      description="The write queue: every proposed change with a before/after diff, the master lock, publish and one-click revert. The write path starts in Phase 4."
      phase="Phase 4"
    />
  );
}
