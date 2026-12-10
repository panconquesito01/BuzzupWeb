import Link from "next/link";
import type { Locale } from "@/lib/api";
import { requiredDocuments } from "@/lib/legal-catalog";
export function RegistrationAgreements({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <fieldset className="registration-agreements">
      <legend>{en ? "Legal agreements" : "Acuerdos legales"}</legend>
      <p>
        {en
          ? "Review the documents before creating your account. These are drafts for the local development edition."
          : "Revisa los documentos antes de crear tu cuenta. Son borradores para la edición local de desarrollo."}
      </p>
      {requiredDocuments.map((d) => (
        <label className="check-label" key={d.field}>
          <input type="checkbox" name={d.field} required />
          <span>
            {en ? d.en : d.es}{" "}
            <Link href={`/legal/${d.slug}`} target="_blank" rel="noopener">
              {en ? "Read" : "Leer"}
            </Link>
          </span>
        </label>
      ))}
      <div className="optional-agreements">
        <strong>
          {en ? "Optional consent" : "Consentimientos opcionales"}
        </strong>
        <label className="check-label">
          <input type="checkbox" disabled />
          <span>
            {en
              ? "Commercial and promotional messages · not enabled"
              : "Comunicaciones comerciales y promocionales · no habilitadas"}
          </span>
        </label>
        <label className="check-label">
          <input type="checkbox" disabled />
          <span>
            {en
              ? "Personalized advertising · not enabled"
              : "Publicidad personalizada · no habilitada"}
          </span>
        </label>
        <small>
          {en
            ? "Neither option is required. We will ask separately if these services are enabled."
            : "Ninguna opción es obligatoria. Se solicitarán por separado si se habilitan estos servicios."}
        </small>
      </div>
    </fieldset>
  );
}
