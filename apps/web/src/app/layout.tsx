import { SkipLink } from "@/components/navigation/skip-link";
import { copy } from "@/lib/copy";
import type { Metadata } from "next";
import { serverPreferences } from "@/lib/server-preferences";
import { CookiePreferences } from "@/components/privacy/cookie-preferences";
import { DraftStorageProvider } from "@/components/privacy/draft-storage";
import { SignOutProvider } from "@/components/privacy/sign-out";
import { SitePreferences } from "@/components/navigation/site-preferences";
import { RouteShell } from "@/components/navigation/route-shell";
import { PlaybackPreferencesProvider } from "@/components/media/playback-preferences";
import "./globals.css";
const baseMetadata: Metadata = {
  title: "BuzzUp — Lo que te mueve, nos conecta",
  description:
    "Un espacio para compartir ideas, descubrir personas y empezar buenas conversaciones.",
  robots: { index: false, follow: false },
  icons: {
    icon: "/brand/buzzup-symbol.svg",
    apple: "/brand/buzzup-symbol.svg",
  },
};
export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await serverPreferences();
  return {
    ...baseMetadata,
    title: `BuzzUp — ${copy(locale).tagline}`,
    description: copy(locale).subheading,
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, theme, choice, muted } = await serverPreferences();
  return (
    // Extensions can inject root attributes before hydration (for example data-xt-extension-active).
    // Limit tolerance to this element; descendant content retains hydration validation.
    <html lang={locale} data-theme={theme} suppressHydrationWarning>
      <body>
        <DraftStorageProvider>
          <SitePreferences locale={locale} theme={theme}>
            <SkipLink />
            <CookiePreferences initial={choice} />
            <PlaybackPreferencesProvider initialMuted={muted}>
              <SignOutProvider>
                <RouteShell>{children}</RouteShell>
              </SignOutProvider>
            </PlaybackPreferencesProvider>
          </SitePreferences>
        </DraftStorageProvider>
      </body>
    </html>
  );
}
