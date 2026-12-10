import { serverPreferences } from "@/lib/server-preferences";
import Link from "next/link";
import { Brand } from "@/components/ui";

export default async function HelpPage() {
  const en = (await serverPreferences()).locale === "en";
  const sections = en
    ? [
        [
          "Make this space yours",
          "Switch between comfortable and compact views above the feed. Your choice, theme and language persist in this browser only when you allow functional storage.",
        ],
        [
          "Load more content",
          "Profiles, comments and Reels start at the first page automatically. Load more appears when another page is available. If a list fails after an update, reopen the section and choose Retry if needed.",
        ],
        [
          "Discover and connect",
          "For you shows public posts in chronological order. Following shows posts from people you follow; Saved brings together your bookmarks. Switching sections clears search and topic filters. Use Following on an author to unfollow them.",
        ],
        [
          "Share an idea",
          "Sign in and choose Create post. Your text, topic and audience stay in this browser for your account when storage is available. After publishing to Followers, your conversation opens directly. Attach up to four JPEG/PNG/WebP images (8 MB each) or one MP4/WebM video (50 MB, 3 minutes). You choose whether downloads are allowed.",
        ],
        [
          "Keep the conversation going",
          "Like, save, copy a link or choose Reply. Sign in to reply replaces the conversation temporarily; closing access or signing in returns you to it. Comment drafts and attachments stay scoped to your account and thread. Optional functional storage can keep them between visits. Failed reply loads offer Retry. Use Close or Escape to return to your feed.",
        ],
        [
          "Videos, Reels and GIFs",
          "Open a media post to see the file and comments side by side on desktop. Reels keep a vertical 9:16 frame with comments on the right; on mobile they appear below. Use ↑/↓ or scroll over the video to switch reels. Scrolling comments stays within the conversation. Tap the video to pause or resume. Floating BuzzUp controls place playback in the center, sound in a corner and a thin timeline along the edge. Secondary controls fade while playing; move the pointer or use Tab to bring them back. They include ±10-second skips, seeking, sound and fullscreen. GIFs only have an animation pause button. Sound stays as you chose across videos; functional cookies also remember it after reloading. If autoplay with sound is blocked, press Play with sound. The three-dot menu contains file options and any permitted download. In comments, attach images/video or choose GIF to search GIPHY, select a result and post it. This opens GIF search, not a device file picker. Searches and GIF media load from the external provider. Reduced motion disables automatic playback; you can still press Play.",
        ],
        [
          "Control your privacy",
          "Open My profile to edit your name, birth date and bio. Your real name is hidden by default. The visibility setting makes it public on your profile and posts; email and birth date stay private. Declared information is not verified identity or proof of age.",
        ],
        [
          "About this development edition",
          "Register with accurate details and a unique username. You must declare that you are at least 18 and accept the guidelines. Email confirmation is required. SMTP installations send a link valid for 24 hours; check spam or use Sign in → Resend confirmation after one minute. Confirmation does not sign you in automatically. Use the password you chose at registration, or Forgot your password? to request a one-hour recovery link. Test installations use a local development mailbox. Localhost links work only on the computer running BuzzUp. Communities, subscriptions, private messaging and restricted content are not enabled yet.",
        ],
      ]
    : [
        [
          "Hazlo a tu manera",
          "Cambia entre la vista cómoda y la compacta encima del feed. Tu elección, el tema y el idioma se recuerdan entre visitas si autorizas almacenamiento funcional.",
        ],
        [
          "Carga más contenido",
          "Los perfiles, comentarios y Reels comienzan automáticamente en la primera página. Cargar más aparece cuando hay otra página disponible. Si una lista falla después de una actualización, vuelve a abrir la sección y pulsa Reintentar si lo necesitas.",
        ],
        [
          "Descubre y conecta",
          "Para ti muestra publicaciones públicas en orden cronológico. Siguiendo reúne las de las personas que sigues; Guardados, tus publicaciones favoritas. Cambiar de sección limpia búsqueda y temas. El control Siguiendo del autor permite dejar de seguirlo.",
        ],
        [
          "Comparte una idea",
          "Entra y elige Crear publicación. Texto, tema y audiencia se conservan como borrador por cuenta si el navegador permite almacenamiento. Al publicar para Seguidores se abre directamente tu conversación. Adjunta hasta cuatro imágenes JPEG/PNG/WebP (8 MB cada una) o un vídeo MP4/WebM (50 MB, 3 minutos). Tú eliges si permites descargar tus archivos.",
        ],
        [
          "Continúa la conversación",
          "Da Me gusta, guarda, copia un enlace o pulsa Responder. Entrar para responder sustituye temporalmente la conversación; al cancelar el acceso o entrar vuelves a ella. Los borradores y adjuntos de comentarios pertenecen a tu cuenta e hilo. El almacenamiento funcional opcional puede conservarlos entre visitas. Si falla la carga de respuestas, pulsa Reintentar. Usa Cerrar o Escape para volver al feed.",
        ],
        [
          "Vídeos, Reels y GIF",
          "Abre una publicación multimedia para ver el archivo y los comentarios en dos columnas en escritorio. Reels mantiene un marco vertical 9:16 con comentarios a la derecha; en móvil aparecen debajo. Usa ↑/↓ o la rueda sobre el vídeo para cambiar de reel. Sobre los comentarios, desplazas la conversación. Toca el vídeo para pausar o reanudar. Los controles flotantes de BuzzUp sitúan reproducción en el centro, sonido en una esquina y una línea fina de progreso en el borde. Los controles secundarios se ocultan al reproducir; mueve el puntero o usa Tab para recuperarlos. Incluyen saltos de ±10 segundos, progreso, sonido y pantalla completa. Los GIF solo tienen un botón para pausar la animación. Tu elección de sonido se conserva entre vídeos; con cookies funcionales, también al recargar. Si se bloquea la reproducción con audio, pulsa Reproducir con sonido. Los tres puntos reúnen opciones y la descarga permitida por el autor. Al comentar, adjunta imágenes/vídeo o pulsa GIF para buscar en GIPHY, elegir un resultado y publicarlo. Se abre un buscador, no los archivos del dispositivo. La búsqueda y sus archivos se cargan desde el proveedor externo. Reducir movimiento impide la reproducción automática, pero puedes pulsar Reproducir.",
        ],
        [
          "Decide qué compartes",
          "Abre Mi perfil para editar nombres, fecha de nacimiento y biografía. Tu nombre real está oculto por defecto. La opción de visibilidad lo hace público en tu perfil y publicaciones; correo y fecha de nacimiento siguen privados. Los datos declarados no equivalen a identidad ni edad verificadas.",
        ],
        [
          "Sobre esta edición de desarrollo",
          "Regístrate con información real y un username único. Debes declarar que eres mayor de 18 años y aceptar las normas. Debes confirmar el correo. Con SMTP recibes un enlace válido por 24 horas; revisa spam o usa Entrar → Reenviar confirmación tras un minuto. Confirmar no inicia sesión automáticamente. Usa la contraseña que elegiste al registrarte o ¿Olvidaste tu contraseña? para solicitar un enlace de recuperación de una hora. Los entornos de pruebas usan una bandeja local. Los enlaces localhost funcionan solo en el equipo que ejecuta BuzzUp. Comunidades, suscripciones, mensajes privados y contenido restringido todavía no están habilitados.",
        ],
      ];
  return (
    <main id="main" className="standalone help-page">
      <Brand />
      <h1>
        {en ? "A little help to get started." : "Todo listo para empezar."}
      </h1>
      <p>
        {en
          ? "Your guide to the current BuzzUp experience."
          : "Tu guía para la experiencia actual de BuzzUp."}
      </p>
      {sections.map(([title, body]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      <div className="help-actions">
        <Link className="button button-coral" href="/">
          {en ? "Back to BuzzUp" : "Volver a BuzzUp"}
        </Link>
        <Link href="/normas">
          {en ? "Community guidelines" : "Normas de convivencia"}
        </Link>
      </div>
    </main>
  );
}
