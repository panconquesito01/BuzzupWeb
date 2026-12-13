"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { message } from "@/lib/i18n/messages";
import Link from "@/components/navigation/localized-link";
export default function Guidelines() {
  const { locale } = useSitePreferences();
  return (
    <main id="main" className="standalone">
      <Link className="brand" href="/">
        BuzzUp
      </Link>
      <h1>
        {message(
          locale,
          "A space to share. With respect.",
          "Un espacio para compartir. Con respeto.",
        )}
      </h1>
      <p>
        {message(
          locale,
          "BuzzUp is being built as a general social network for adults. This local development edition supports general text posts and conversations.",
          "BuzzUp se está construyendo como una red social generalista para adultos. Esta edición local admite publicaciones de texto general y conversaciones.",
        )}
      </p>
      <ul>
        <li>
          {message(
            locale,
            "Keep your account information truthful. Your real name is private unless you choose to display it.",
            "Mantén información real en tu cuenta. Tu nombre real es privado hasta que decidas mostrarlo.",
          )}
        </li>
        <li>
          {message(
            locale,
            "Respect other people. Threats, harassment, fraud and sharing private information are not allowed.",
            "Respeta a las demás personas. No se admiten amenazas, acoso, fraude ni difusión de información privada.",
          )}
        </li>
        <li>
          {message(
            locale,
            "Only share content you have the right to publish.",
            "Comparte únicamente contenido que tengas derecho a publicar.",
          )}
        </li>
        <li>
          {message(
            locale,
            "Restricted categories, verification, clubs, billing and the complete moderation workflow are not enabled in this increment.",
            "Las categorías restringidas, verificaciones, clubs, cobros y el flujo completo de moderación todavía no están habilitados en este incremento.",
          )}
        </li>
      </ul>
      <p>
        {message(
          locale,
          "Production policies and regional availability will be published before the public launch.",
          "Las políticas de producción y la disponibilidad por territorio se publicarán antes del lanzamiento público.",
        )}
      </p>
      <Link className="button button-ink" href="/">
        {message(locale, "Back to BuzzUp", "Volver a BuzzUp")}
      </Link>
    </main>
  );
}
