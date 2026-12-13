import { serverPreferences } from "@/lib/server-preferences";
import { SocialApp } from "@/components/social-app";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; query?: string }>;
}) {
  const filters = await searchParams;
  const p = await serverPreferences();
  return (
    <SocialApp
      key={`${filters.view ?? "discover"}:${(filters.query ?? "").slice(0, 100)}`}
      initialKind={
        filters.view === "saved" || filters.view === "following"
          ? filters.view
          : "discover"
      }
      initialQuery={(filters.query ?? "").slice(0, 100)}
      initialDensity={p.density}
      initialLocale={p.locale}
      initialTheme={p.theme}
    />
  );
}
