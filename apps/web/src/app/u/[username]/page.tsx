import { serverPreferences } from "@/lib/server-preferences";
import { ProfilePage } from "@/components/profiles/profile-page";
export default async function Profile({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { locale } = await serverPreferences();
  return <ProfilePage username={username} locale={locale} />;
}
