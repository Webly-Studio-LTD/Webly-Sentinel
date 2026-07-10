import SectionStub from "@/components/console/SectionStub";

export default function ApprovalsSection({ params }: { params: { siteId: string } }) {
  return (
    <SectionStub
      siteId={params.siteId}
      title="Approvals"
      description="The write queue: every proposed change with a before/after diff, the master lock, publish and one-click revert. The write path starts in Phase 4."
      phase="Phase 4"
    />
  );
}
