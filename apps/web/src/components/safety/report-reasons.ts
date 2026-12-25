import type { Locale } from "@/lib/api";
import { message } from "@/lib/i18n/messages";
export function reportReasons(locale: Locale): Record<string, string> {
  return {
    MinorSafety: message(
      locale,
      "It endangers or sexualizes a minor",
      "Pone en riesgo o sexualiza a un menor",
    ),
    Illegal: message(
      locale,
      "It is illegal or encourages crime",
      "Es ilegal o promueve un delito",
    ),
    Harassment: message(
      locale,
      "Harassment, hate or threats",
      "Acoso, odio o amenazas",
    ),
    SexualContent: message(
      locale,
      "Sexual content or intimate images without consent",
      "Contenido sexual o imágenes íntimas sin consentimiento",
    ),
    Violence: message(
      locale,
      "Violence or self-harm",
      "Violencia o autolesión",
    ),
    Impersonation: message(
      locale,
      "Pretends to be someone else",
      "Se hace pasar por otra persona",
    ),
    Spam: message(locale, "Spam or a scam", "Spam o estafa"),
    Other: message(locale, "Something else", "Otro motivo"),
  };
}
