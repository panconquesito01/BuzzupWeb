import { serverPreferences } from "@/lib/server-preferences";
import Link from "next/link";
import { Brand } from "@/components/ui";
import { catalog } from "@/lib/legal-catalog";
import { CookieSettingsLink } from "@/components/privacy/cookie-preferences";
export default async function LegalCenter() {
  const locale = (await serverPreferences()).locale;
  const en = locale === "en";
  return (
    <main id="main" className="legal-page">
      <header>
        <Brand />
        <Link href="/">{en ? "Back to BuzzUp" : "Volver a BuzzUp"}</Link>
      </header>
      <div className="legal-intro">
        <span>{en ? "Legal center" : "Centro legal"}</span>
        <h1>
          {en ? "Your space. Clear rules." : "Tu espacio. Reglas claras."}
        </h1>
        <p>
          {en
            ? "How we handle your data, content and choices."
            : "Cómo tratamos tus datos, tu contenido y tus decisiones."}
        </p>
      </div>
      <aside className="legal-draft">
        <strong>
          {en
            ? "Drafts for the development edition"
            : "Borradores de la edición de desarrollo"}
        </strong>
        <p>
          {en
            ? "Operator: a natural person in Colombia. Public address/phone, retention schedules, provider arrangements and legal review are pending. These texts do not establish universal compliance or authorize public launch."
            : "Responsable: persona natural en Colombia. Faltan dirección/teléfono públicos, plazos de conservación, acuerdos con proveedores y revisión jurídica. Estos textos no acreditan cumplimiento universal ni autorizan el lanzamiento público."}
        </p>
      </aside>
      <ol className="legal-document-list">
        {catalog.documents.map((d) => (
          <li key={d.slug}>
            <Link href={`/legal/${d.slug}`}>
              <strong>{d.title[locale]}</strong>
              <small>
                {d.classification === "conditional"
                  ? en
                    ? "Feature not active"
                    : "Función no activa"
                  : (en ? "Draft · " : "Borrador · ") + catalog.version}
              </small>
            </Link>
          </li>
        ))}
      </ol>
      <footer>
        <p>
          {catalog.operator.name} · Colombia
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
