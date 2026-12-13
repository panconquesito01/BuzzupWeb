"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { legalLocale } from "@/lib/i18n/locales";

import { message } from "@/lib/i18n/messages";
import Link from "@/components/navigation/localized-link";
import { Brand } from "@/components/ui";
import { catalog } from "@/lib/legal-catalog";
import { CookieSettingsLink } from "@/components/privacy/cookie-preferences";
export default function LegalCenter() {
  const { locale } = useSitePreferences();

  return (
    <main id="main" className="legal-page">
      <header>
        <Brand />

        <Link href="/">
          {message(locale, "Back to BuzzUp", "Volver a BuzzUp")}
        </Link>
      </header>
      <div className="legal-intro">
        <span>{message(locale, "Legal center", "Centro legal")}</span>
        <h1>
          {message(
            locale,
            "Your space. Clear rules.",
            "Tu espacio. Reglas claras.",
          )}
        </h1>
        <p>
          {message(
            locale,
            "How we handle your data, content and choices.",
            "Cómo tratamos tus datos, tu contenido y tus decisiones.",
          )}
        </p>
      </div>
      <aside className="legal-draft">
        <strong>
          {message(
            locale,
            "Drafts for the development edition",
            "Borradores de la edición de desarrollo",
          )}
        </strong>
        <p>
          {message(
            locale,
            "Operator: a natural person in Colombia. Public address/phone, retention schedules, provider arrangements and legal review are pending. These texts do not establish universal compliance or authorize public launch.",
            "Responsable: persona natural en Colombia. Faltan dirección/teléfono públicos, plazos de conservación, acuerdos con proveedores y revisión jurídica. Estos textos no acreditan cumplimiento universal ni autorizan el lanzamiento público.",
          )}
        </p>
      </aside>
      <ol className="legal-document-list">
        {catalog.documents.map((d) => (
          <li key={d.slug}>
            <Link href={`/legal/${d.slug}`}>
              <strong>{d.title[legalLocale(locale)]}</strong>
              <small>
                {d.classification === "conditional"
                  ? message(locale, "Feature not active", "Función no activa")
                  : message(locale, "Draft · ", "Borrador · ") +
                    catalog.version}
              </small>
            </Link>
          </li>
        ))}
      </ol>
      <footer>
        <p>
          {catalog.operator.name} · {message(locale, "Colombia", "Colombia")}
          <br />
          <a href={`mailto:${catalog.operator.email}`}>
            {catalog.operator.email}
          </a>
        </p>
        <CookieSettingsLink locale={locale} />
      </footer>
    </main>
  );
}
