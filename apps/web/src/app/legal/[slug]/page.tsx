import { serverPreferences } from "@/lib/server-preferences";
import { notFound } from "next/navigation";
import Link from "next/link";
import { catalog } from "@/lib/legal-catalog";
import { Brand } from "@/components/ui";
export default async function LegalDocument({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const d = catalog.documents.find((d) => d.slug === slug);
  if (!d) notFound();
  const locale = (await serverPreferences()).locale;
  const en = locale === "en";
  return (
    <main id="main" className="legal-page legal-document">
      <header>
        <Brand />
        <Link href="/legal">
          {en ? "All documents" : "Todos los documentos"}
        </Link>
      </header>
      <p className="legal-version">
        {en ? "Draft · version" : "Borrador · versión"} {catalog.version}
      </p>
      <h1>{d.title[locale]}</h1>
      <aside className="legal-draft">
        {en
          ? "Draft pending completion and legal review before public operation. Descriptions of future features do not activate them."
          : "Borrador pendiente de completar y revisar jurídicamente antes de una operación pública. Describir funciones futuras no las activa."}
      </aside>
      <nav aria-label={en ? "On this page" : "En esta página"}>
        {d.sections.map((s, i) => (
          <a key={i} href={`#section-${i}`}>
            {s.heading[locale]}
          </a>
        ))}
      </nav>
      {d.sections.map((s, i) => (
        <section key={i} id={`section-${i}`}>
          <h2>{s.heading[locale]}</h2>
          <p>{s.text[locale]}</p>
        </section>
      ))}
      <footer>
        <p>
          {catalog.operator.name} · Colombia
          <br />
          <a href={`mailto:${catalog.operator.email}`}>
            {catalog.operator.email}
          </a>
        </p>
        <Link href="/legal">
          {en ? "Back to legal center" : "Volver al centro legal"}
        </Link>
      </footer>
    </main>
  );
}
