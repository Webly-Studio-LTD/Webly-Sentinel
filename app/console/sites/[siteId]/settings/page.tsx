import SectionStub from "@/components/console/SectionStub";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SettingsSection({ params }: { params: { siteId: string } }) {
  const { site } = await requireSite(params.siteId);
  return (
    <SectionStub
      siteUrl={site.url}
      title="Settings"
      description="Connections (Search Console, WordPress plugin), the master lock, and the operator pro-view toggle. Connections arrive in Phase 3; the lock in Phase 4."
      phase="Phase 3"
    />
  );
}
