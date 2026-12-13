import { message } from "@/lib/i18n/messages";
import Link from "@/components/navigation/localized-link";
import type { Locale } from "@/lib/api";
import { requiredDocuments } from "@/lib/legal-catalog";
export function RegistrationAgreements({
  locale,
  formId,
  review = false,
}: {
  locale: Locale;
  formId?: string;
  review?: boolean;
}) {
  return (
    <fieldset className="registration-agreements">
      <legend>{message(locale, "Legal agreements", "Acuerdos legales")}</legend>
      <p>
        {review || formId
          ? message(
              locale,
              "Read the current documents and select each agreement before saving.",
              "Lee los documentos actuales y marca cada acuerdo antes de guardar.",
            )
          : message(
              locale,
              "Review the documents before creating your account. These are drafts for the local development edition.",
              "Revisa los documentos antes de crear tu cuenta. Son borradores para la edición local de desarrollo.",
            )}
      </p>

      {requiredDocuments.map((d) => (
        <label className="check-label" key={d.field}>
          <input type="checkbox" name={d.field} required form={formId} />
          <span>
            {message(locale, d.en, d.es)}{" "}
            <Link href={`/legal/${d.slug}`} target="_blank" rel="noopener">
              {message(locale, "Read", "Leer")}
            </Link>
          </span>
        </label>
      ))}
      <div className="optional-agreements">
        <strong>
          {message(locale, "Optional consent", "Consentimientos opcionales")}
        </strong>
        <p>
          {message(
            locale,
            "You can choose commercial email updates separately after creating your account, in Personal data. Personalized advertising is not enabled.",
            "Podrás elegir las novedades comerciales por correo por separado después de crear tu cuenta, en Datos personales. La publicidad personalizada no está habilitada.",
          )}
        </p>
        <small>
          {message(
            locale,
            "Neither is required to create or use your account.",
            "No son requisitos para crear ni usar tu cuenta.",
          )}
        </small>
      </div>
    </fieldset>
  );
}
