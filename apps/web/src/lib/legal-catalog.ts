import catalog from "../../../../content/legal/catalog.json";
export { catalog };
export const legalVersion = catalog.version;
export const requiredDocuments = [
  {
    field: "legal-terms",
    slug: "terminos",
    es: "Acepto los Términos y condiciones de uso.",
    en: "I accept the Terms of use.",
  },
  {
    field: "legal-privacy",
    slug: "privacidad",
    es: "He leído la Política de privacidad y tratamiento de datos personales.",
    en: "I have read the Privacy and personal data policy.",
  },
  {
    field: "legal-data",
    slug: "autorizacion-datos",
    es: "Autorizo el tratamiento de mis datos para las finalidades informadas.",
    en: "I authorize processing of my data for the informed purposes.",
  },
  {
    field: "legal-community",
    slug: "comunidad",
    es: "Acepto las Normas de la comunidad.",
    en: "I accept the Community guidelines.",
  },
];
export function agreementsFromForm(data: FormData) {
  return {
    version: legalVersion,
    terms: data.get("legal-terms") === "on",
    privacyRead: data.get("legal-privacy") === "on",
    dataAuthorization: data.get("legal-data") === "on",
    community: data.get("legal-community") === "on",
    commercial: false,
    personalizedAds: false,
  };
}
