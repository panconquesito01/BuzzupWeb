import { serverPreferences } from "@/lib/server-preferences";
import { SocialApp } from "@/components/social-app";
export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const preferences = await serverPreferences();
  const { id } = await params;
  return (
    <SocialApp
      initialDensity={
        preferences.density === "compact" ? "compact" : "comfortable"
      }
      initialLocale={preferences.locale}
      initialTheme={preferences.theme}
      initialPostId={id}
    />
  );
}
