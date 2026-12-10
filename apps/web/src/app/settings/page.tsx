import { serverPreferences } from "@/lib/server-preferences";
import { SettingsPage } from "@/components/settings/settings-page";
export default async function Settings() {
  const p = await serverPreferences();
  return <SettingsPage locale={p.locale} theme={p.theme} density={p.density} />;
}
