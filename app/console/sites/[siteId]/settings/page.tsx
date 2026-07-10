import SectionStub from "@/components/console/SectionStub";

export default function SettingsSection({ params }: { params: { siteId: string } }) {
  return (
    <SectionStub
      siteId={params.siteId}
      title="Settings"
      description="Connections (Search Console, WordPress plugin), the master lock, and the operator pro-view toggle. Connections arrive in Phase 3; the lock in Phase 4."
      phase="Phase 3"
    />
  );
}
