"use client";
import { useSitePreferences } from "@/components/navigation/site-preferences";
import { message } from "@/lib/i18n/messages";
import Link from "@/components/navigation/localized-link";
import { Brand } from "@/components/ui";

export default function HelpPage() {
  const { locale } = useSitePreferences();
  const en = locale !== "es";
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
          "Photos and optional titles",
          "A title is optional and appears in bold above the description. Use Edit photo to crop, rotate, zoom and adjust brightness or contrast. Apply changes prepares the photo; publish or save to update the post.",
        ],
        [
          "Comments and replies",
          "Like, reply or share from each comment. Replies show who they address. Hiding replies keeps an open edit. The three-dot menu contains edit and delete; deletion asks for confirmation.",
        ],
        [
          "Withdraw a post",
          "Open your post menu and choose Withdraw post. Review the BuzzUp confirmation and confirm or cancel. If the request fails, the post stays visible and you can retry.",
        ],
        [
          "Edit your posts",
          "Open your post menu and choose Edit post. Change the text, GIF or files and save. Likes and comments stay. If another window changed it, load the latest version. Closing with unsaved changes asks for confirmation.",
        ],
        [
          "Keep the conversation going",
          "Like, save, copy a link or choose Reply. Sign in to reply replaces the conversation temporarily; closing access or signing in returns you to it. Comment drafts and attachments stay scoped to your account and thread. Optional functional storage can keep them between visits. Failed reply loads offer Retry. Use Close or Escape to return to your feed.",
        ],
        [
          "Videos, Reels and GIFs",
          "Open a media post to see the file and comments side by side on desktop. Reels keep a vertical 9:16 frame with comments on the right; on mobile they appear below. Use ↑/↓ or scroll over the video and empty page areas to switch reels. Scrolling comments stays within the conversation. Tap the video to pause or resume. Floating BuzzUp controls place playback in the center, sound in a corner and a thin timeline along the edge. Secondary controls fade while playing; move the pointer or use Tab to bring them back. They include ±10-second skips, seeking, sound and fullscreen. GIFs only have an animation pause button. Sound stays as you chose across videos; functional cookies also remember it after reloading. If autoplay with sound is blocked, press Play with sound. The three-dot menu contains file options and any permitted download. In comments, attach images/video or choose GIF to search GIPHY, select a result and post it. This opens GIF search, not a device file picker. Searches and GIF media load from the external provider. Reduced motion disables automatic playback; you can still press Play.",
        ],
        [
          "Categories and hashtags",
          "Choose or create a category when publishing. Follow your curiosity ranks up to ten categories from public activity in the last 24 hours; See all categories opens the directory. Type # for hashtag suggestions, use arrow keys and Enter, or select a trending tag. Published hashtags open exact searches. Search also finds public profiles by username without exposing hidden personal details.",
        ],
        [
          "Popular GIFs in BuzzUp",
          "Choose Popular GIFs in BuzzUp while creating a post to reuse a GIPHY GIF already used publicly here. Rankings count BuzzUp posts and comments from the last 24 hours, not external GIPHY trends. Search GIFs needs a search term. Images uploaded by other users are not offered for reuse yet.",
        ],
        [
          "Edit your profile pictures",
          "Choose a photo or GIF up to 8 MB, drag and zoom to crop your circular avatar or 3:1 cover, then save. Every new saved picture creates a public post; changing or removing your picture does not remove earlier posts. Reduced motion uses a still preview.",
        ],
        [
          "Secure your account",
          "Settings → Account includes an authenticator, ten single-use recovery codes and passkeys. Store recovery codes safely; a new list invalidates the previous one. Password sign-in requires your second factor when enabled. Passkeys provide an alternative using device verification, require a compatible browser and HTTPS or localhost, and do not send biometrics to BuzzUp. Your optional secondary phone has no SMS recovery yet.",
        ],
        [
          "Report or block someone",
          "Open the three dots on a post, comment or profile. Report sends it to the review queue; the author does not see who reported it. Block hides both accounts from each other and removes follows; undo it in Settings → Privacy.",
        ],
        [
          "Close sessions or delete your account",
          "Settings → Security and access closes every other session. Deleting hides your profile and posts immediately; sign in within 14 days to keep the account. After that, your personal data and content are erased.",
        ],
        [
          "Limits that protect everyone",
          "There are limits on posts, comments, files and sign-in attempts. When you reach one, BuzzUp tells you when to try again and keeps your draft.",
        ],
        [
          "Control your privacy",
          "Open My profile to edit your name, birth date, bio and optional details. Choose field visibility for gender, pronouns, location, website and interests; email, birth date and phone stay private. Your real name is hidden by default. The visibility setting makes it public on your profile and posts; email and birth date stay private. Declared information is not verified identity or proof of age.",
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
          "Fotos y título opcional",
          "El título es opcional y aparece en negrita encima de la descripción. Usa Editar foto para recortar, girar, acercar y ajustar brillo o contraste. Aplicar cambios prepara la foto; publica o guarda para actualizar la publicación.",
        ],
        [
          "Comentarios y respuestas",
          "Puedes dar me gusta, responder o compartir cada comentario. Las respuestas muestran a quién se dirigen. Ocultarlas conserva una edición abierta. Los tres puntos reúnen editar y eliminar; eliminar pide confirmación.",
        ],
        [
          "Retirar una publicación",
          "Abre los tres puntos de tu publicación y elige Retirar publicación. Revisa la confirmación de BuzzUp y confirma o cancela. Si la petición falla, la publicación sigue visible y puedes reintentar.",
        ],
        [
          "Edita tus publicaciones",
          "Abre los tres puntos de tu publicación y elige Editar publicación. Cambia el texto, GIF o archivos y guarda. Los me gusta y comentarios se conservan. Si otra ventana la modificó, carga la versión actual. Cerrar con cambios sin guardar requiere confirmación.",
        ],
        [
          "Vídeos, Reels y GIF",
          "Abre una publicación multimedia para ver el archivo y los comentarios en dos columnas en escritorio. Reels mantiene un marco vertical 9:16 con comentarios a la derecha; en móvil aparecen debajo. Usa ↑/↓ o la rueda sobre el vídeo y las áreas vacías para cambiar de reel. Sobre los comentarios, desplazas la conversación. Toca el vídeo para pausar o reanudar. Los controles flotantes de BuzzUp sitúan reproducción en el centro, sonido en una esquina y una línea fina de progreso en el borde. Los controles secundarios se ocultan al reproducir; mueve el puntero o usa Tab para recuperarlos. Incluyen saltos de ±10 segundos, progreso, sonido y pantalla completa. Los GIF solo tienen un botón para pausar la animación. Tu elección de sonido se conserva entre vídeos; con cookies funcionales, también al recargar. Si se bloquea la reproducción con audio, pulsa Reproducir con sonido. Los tres puntos reúnen opciones y la descarga permitida por el autor. Al comentar, adjunta imágenes/vídeo o pulsa GIF para buscar en GIPHY, elegir un resultado y publicarlo. Se abre un buscador, no los archivos del dispositivo. La búsqueda y sus archivos se cargan desde el proveedor externo. Reducir movimiento impide la reproducción automática, pero puedes pulsar Reproducir.",
        ],
        [
          "Categorías y hashtags",
          "Selecciona o crea una categoría al publicar. Sigue tu curiosidad ordena hasta diez categorías con actividad pública de las últimas 24 horas; Ver todas las categorías abre el directorio. Escribe # para ver sugerencias de hashtags, usa flechas y Enter o pulsa una etiqueta en tendencia. Las etiquetas publicadas abren búsquedas exactas. La búsqueda también encuentra perfiles por username sin exponer datos personales ocultos.",
        ],
        [
          "GIF populares en BuzzUp",
          "Al crear una publicación, pulsa GIF populares en BuzzUp para reutilizar un GIF de GIPHY ya usado públicamente aquí. El ranking cuenta publicaciones y comentarios de BuzzUp de las últimas 24 horas, no tendencias externas. Buscar GIF requiere una palabra. Las imágenes de otros usuarios todavía no se ofrecen para reutilizar.",
        ],
        [
          "Edita tus fotos",
          "Elige foto o GIF de hasta 8 MB, arrastra y ajusta el zoom para recortar el avatar circular o la portada 3:1 y guarda. Cada imagen nueva guardada genera una publicación pública; cambiarla o quitarla no retira publicaciones anteriores. Reducir movimiento muestra una vista estática.",
        ],
        [
          "Protege tu cuenta",
          "Configuración → Cuenta incluye autenticador, diez códigos de recuperación de un uso y passkeys. Guarda los códigos; una nueva lista invalida la anterior. Entrar con contraseña requiere el segundo factor si está activo. Las passkeys son una alternativa con verificación del dispositivo, necesitan navegador compatible y HTTPS o localhost y no envían biometría a BuzzUp. El teléfono secundario opcional aún no permite recuperar por SMS.",
        ],
        [
          "Denunciar o bloquear a alguien",
          "Abre los tres puntos de una publicación, comentario o perfil. Denunciar lo envía a la lista de revisión; el autor no ve quién lo hizo. Bloquear oculta ambas cuentas entre sí y elimina el seguimiento; puedes deshacerlo en Configuración → Privacidad.",
        ],
        [
          "Cerrar sesiones o eliminar tu cuenta",
          "Configuración → Seguridad y acceso cierra todas las demás sesiones. Eliminar oculta de inmediato tu perfil y tus publicaciones; entra antes de 14 días para conservar la cuenta. Después se borran tus datos personales y tu contenido.",
        ],
        [
          "Límites que protegen a todos",
          "Hay límites de publicaciones, comentarios, archivos e intentos de acceso. Al llegar a uno, BuzzUp te dice cuándo volver a intentarlo y conserva tu borrador.",
        ],
        [
          "Decide qué compartes",
          "Abre Mi perfil para editar nombres, fecha de nacimiento, biografía y datos opcionales. Elige por campo si publicas género, pronombres, ubicación, web e intereses; correo, nacimiento y teléfono permanecen privados. Tu nombre real está oculto por defecto. La opción de visibilidad lo hace público en tu perfil y publicaciones; correo y fecha de nacimiento siguen privados. Los datos declarados no equivalen a identidad ni edad verificadas.",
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
        {message(
          locale,
          "A little help to get started.",
          "Todo listo para empezar.",
        )}
      </h1>
      <p>
        {message(
          locale,
          "Your guide to the current BuzzUp experience.",
          "Tu guía para la experiencia actual de BuzzUp.",
        )}
      </p>
      {sections.map(([title, body]) => (
        <section key={title}>
          <h2>{message(locale, title)}</h2>
          <p>{message(locale, body)}</p>
        </section>
      ))}
      <section>
        <h2>
          {message(locale, "Language and publishing", "Idioma y publicaciones")}
        </h2>
        <p>
          {message(
            locale,
            "Legal documents and account emails follow your selected language. Internal links keep it when you reload. The wider post editor scrolls while Publish stays visible. In option lists, use the arrow keys, Enter to choose and Escape to close the list.",
            "Los documentos legales y correos de cuenta usan el idioma elegido. Los enlaces internos lo conservan al recargar. El editor de publicación es más amplio: desplaza su contenido mientras Publicar sigue visible. En las listas usa las flechas, Enter para elegir y Escape para cerrar la lista.",
          )}
        </p>
      </section>
      <section>
        <h2>
          {message(
            locale,
            "Legal agreements saved",
            "Acuerdos legales guardados",
          )}
        </h2>
        <p>
          {message(
            locale,
            "Save changes in your profile also saves the four agreements you selected. Settings shows the saved record. Post descriptions appear above media, and GIFs keep their original proportions. Choose Share to repost a public post to your profile or copy a profile link.",
            "Guardar cambios del perfil también guarda los cuatro acuerdos que marques. Configuración muestra el registro guardado. La descripción va encima de los archivos y los GIF conservan sus proporciones. En Compartir puedes republicar una publicación pública en tu perfil o copiar el enlace de un perfil.",
          )}
        </p>
      </section>
      <section>
        <h2>{message(locale, "Post files", "Archivos de la publicación")}</h2>
        <p>
          {message(
            locale,
            "Open a photo or GIF to view it larger with comments. Use arrows or thumbnails to move through the post; on a phone, swipe sideways. Your reply draft stays while you browse.",
            "Pulsa una foto o GIF para verlo en grande con sus comentarios. Usa las flechas o miniaturas para recorrer la publicación; en el teléfono, desliza horizontalmente. El borrador de tu respuesta se conserva mientras navegas.",
          )}
        </p>
      </section>
      <p>
        {message(
          locale,
          "Attachments in comments use the same viewer. Choose Back to post to return.",
          "Los adjuntos de los comentarios usan el mismo visor. Elige Volver a la publicación para regresar.",
        )}
      </p>
      <section>
        <h2>{message(locale, "Find a GIF", "Busca un GIF")}</h2>
        <p>
          {message(
            locale,
            "Search for a reaction, scroll through the results and choose a GIF. Load more keeps your place. Escape closes the GIF picker without closing your post or reply.",
            "Busca una reacción, desplázate por los resultados y elige un GIF. Ver más conserva tu posición. Escape cierra el selector de GIF sin cerrar tu publicación o respuesta.",
          )}
        </p>
      </section>
      <section>
        <h2>{message(locale, "Explore a profile", "Explora un perfil")}</h2>
        <p>
          {message(
            locale,
            "Open Followers or Following on a profile to search by username or public name. Clear the search to see the full list again. Only names people chose to make public can be found.",
            "Abre Seguidores o Seguidos en un perfil para buscar por nombre de usuario o nombre público. Limpia la búsqueda para volver a la lista completa. Solo se pueden encontrar los nombres que cada persona decidió hacer públicos.",
          )}
        </p>
      </section>
      <section>
        <h2>{message(locale, "Settings", "Configuración")}</h2>
        <p>
          {message(
            locale,
            "Use Search settings to find a section by its options. Profile changes need Save changes; public-name visibility saves automatically. Appearance explains when functional cookies remember your choices. Security contains passwords, 2FA and passkeys; Agreements shows your acceptance history.",
            "Usa Buscar en configuración para encontrar una sección por sus opciones. El perfil requiere Guardar cambios; la visibilidad del nombre se guarda automáticamente. Apariencia explica cuándo las cookies funcionales recuerdan tus preferencias. Seguridad reúne contraseña, 2FA y passkeys; Acuerdos muestra tu historial de aceptaciones.",
          )}
        </p>
      </section>
      <section>
        <h2>{message(locale, "Notifications", "Notificaciones")}</h2>
        <p>
          {message(
            locale,
            "Notifications update live without reloading. If the connection drops, BuzzUp reconnects and retrieves saved activity. Use All or Unread; only the list scrolls. In language menus, use the scrollbar, mouse wheel, touch or arrow keys; Escape closes the list.",
            "Las notificaciones se actualizan en tiempo real sin recargar. Si se pierde la conexión, BuzzUp se reconecta y recupera la actividad guardada. Usa Todo o Sin leer; solo se desplaza la lista. En los menús de idiomas usa la barra, la rueda del ratón, el gesto táctil o las flechas; Escape cierra la lista.",
          )}
        </p>
        <p>
          {message(
            locale,
            "Use the account photo in the top bar to open your profile, settings, saved posts or sign out. The notification bell shows likes, comments, replies, reposts and new followers. Filter unread activity or mark it as read. Manage new alerts in Settings → Notifications. Multiple photos use a carousel with a blurred background; use arrows, dots or swipe, and open the selected photo to see comments.",
            "Usa la foto de cuenta de la barra superior para abrir tu perfil, configuración, guardados o cerrar sesión. La campana muestra likes, comentarios, respuestas, republicaciones y nuevos seguidores. Filtra la actividad sin leer o márcala como leída. Gestiona nuevos avisos en Configuración → Notificaciones. Varias fotos se muestran en un carrusel con fondo difuminado: usa flechas, puntos o desliza, y abre la foto seleccionada para ver sus comentarios.",
          )}
        </p>
      </section>
      <div className="help-actions">
        <Link className="button button-coral" href="/">
          {message(locale, "Back to BuzzUp", "Volver a BuzzUp")}
        </Link>
        <Link href="/normas">
          {message(locale, "Community guidelines", "Normas de convivencia")}
        </Link>
      </div>
    </main>
  );
}
