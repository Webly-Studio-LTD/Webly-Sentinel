import SettingsPanel from "@/components/console/SettingsPanel";
import ClientAccess from "@/components/console/ClientAccess";
import { getSettings } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SettingsSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const settings = await getSettings(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Settings</h1>
      </header>
      <SettingsPanel
        siteId={site.id}
        siteUrl={site.url}
        propertyString={site.property_string}
        proView={settings.pro_view}
        masterLock={settings.master_lock}
        autoPaused={settings.auto_paused}
        pluginToken={site.plugin_token}
      />
      <div className="mt-4 max-w-2xl">
        <ClientAccess siteId={site.id} />
      </div>
    </main>
  );
}
