"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { legalLocale } from "@/lib/i18n/locales";
import { message } from "@/lib/i18n/messages";
import Link from "@/components/navigation/localized-link";
import { catalog } from "@/lib/legal-catalog";
import { Brand } from "@/components/ui";
export function LegalDocumentView({ slug }: { slug: string }) {
  const { locale } = useSitePreferences();
  const d = catalog.documents.find((d) => d.slug === slug)!;
  return (
    <main id="main" className="legal-page legal-document">
      <header>
        <Brand />

        <Link href="/legal">
          {message(locale, "All documents", "Todos los documentos")}
        </Link>
      </header>
      <p className="legal-version">
        {message(locale, "Draft · version", "Borrador · versión")}{" "}
        {catalog.version}
      </p>
      <h1 lang={legalLocale(locale)}>{d.title[legalLocale(locale)]}</h1>
      <aside className="legal-draft">
        {message(
          locale,
          "Draft pending completion and legal review before public operation. Descriptions of future features do not activate them.",
          "Borrador pendiente de completar y revisar jurídicamente antes de una operación pública. Describir funciones futuras no las activa.",
        )}
      </aside>
      <nav aria-label={message(locale, "On this page", "En esta página")}>
        {d.sections.map((s, i) => (
          <a key={i} href={`#section-${i}`} lang={legalLocale(locale)}>
            {s.heading[legalLocale(locale)]}
          </a>
        ))}
      </nav>
      {d.sections.map((s, i) => (
        <section key={i} id={`section-${i}`} lang={legalLocale(locale)}>
          <h2>{s.heading[legalLocale(locale)]}</h2>
          <p>{s.text[legalLocale(locale)]}</p>
        </section>
      ))}
      <footer>
        <p>
          {catalog.operator.name} · {message(locale, "Colombia", "Colombia")}
          <br />
          <a href={`mailto:${catalog.operator.email}`}>
            {catalog.operator.email}
          </a>
        </p>
        <Link href="/legal">
          {message(locale, "Back to legal center", "Volver al centro legal")}
        </Link>
      </footer>
    </main>
  );
}
