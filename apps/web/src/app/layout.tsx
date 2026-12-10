import type { Metadata } from "next";
import { serverPreferences } from "@/lib/server-preferences";
import { CookiePreferences } from "@/components/privacy/cookie-preferences";
import { DraftStorageProvider } from "@/components/privacy/draft-storage";
import { SitePreferences } from "@/components/navigation/site-preferences";
import { RouteShell } from "@/components/navigation/route-shell";
import { PlaybackPreferencesProvider } from "@/components/media/playback-preferences";
import "./globals.css";
export const metadata: Metadata = {
  title: "BuzzUp — Lo que te mueve, nos conecta",
  description:
    "Un espacio para compartir ideas, descubrir personas y empezar buenas conversaciones.",
  robots: { index: false, follow: false },
  icons: {
    icon: "/brand/buzzup-symbol.svg",
    apple: "/brand/buzzup-symbol.svg",
  },
};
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
        <a className="skip-link" href="#main">
          {locale === "es" ? "Saltar al contenido" : "Skip to content"}
        </a>
        <DraftStorageProvider>
          <CookiePreferences initial={choice} locale={locale} />
          <SitePreferences locale={locale} theme={theme}>
            <PlaybackPreferencesProvider initialMuted={muted}>
              <RouteShell>{children}</RouteShell>
            </PlaybackPreferencesProvider>
          </SitePreferences>
        </DraftStorageProvider>
      </body>
    </html>
  );
}
