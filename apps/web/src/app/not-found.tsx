"use client";
import Link from "@/components/navigation/localized-link";
import { Brand } from "@/components/ui";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { message } from "@/lib/i18n/messages";
import { copy } from "@/lib/copy";
export default function NotFound() {
  const { locale } = useSitePreferences();
  return (
    <main id="main" className="standalone">
      <Brand />
      <h1>
        {message(locale, "Page not found.", "No encontramos esta página.")}
      </h1>
      <p>
        {message(
          locale,
          "Check the link or return to your feed.",
          "Revisa el enlace o vuelve a tu feed.",
        )}
      </p>
      <Link href="/" className="button button-ink">
        {copy(locale).back}
      </Link>
    </main>
  );
}
