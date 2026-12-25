import { message, translateRecord } from "./i18n/messages";
import type { Locale } from "./api";
export const dictionary = {
  es: {
    tagline: "Lo que te mueve, nos conecta.",
    forYou: "Para ti",
    following: "Siguiendo",
    saved: "Guardados",
    profile: "Mi perfil",
    discover: "Tu mundo, un poco más cerca.",
    subheading: "Ideas, personas y conversaciones que vale la pena encontrar.",
    search: "Busca algo que te interese",
    publish: "Publicar",
    write: "¿Qué tienes para contar?",
    create: "Crear publicación",
    signin: "Entrar",
    signup: "Crear cuenta",
    join: "Encuentra a tu gente.",
    joinBody:
      "Comparte lo que piensas, descubre otras miradas y empieza una buena conversación.",
    joinCta: "Unirme a BuzzUp",
    topics: "Sigue tu curiosidad",
    people: "Personas por descubrir",
    follow: "Seguir",
    unfollow: "Dejar de seguir",
    signinToReply: "Entrar para responder",
    all: "Todo",
    technology: "Tecnología",
    design: "Diseño",
    culture: "Cultura",
    life: "Vida cotidiana",
    general: "Conversaciones",
    sample: "Contenido de muestra",
    local: "Edición de desarrollo",
    localBody:
      "Cuentas de muestra identificadas. Tus publicaciones se guardan en la base de datos local.",
    reply: "Responder",
    share: "Copiar enlace",
    like: "Me gusta",
    save: "Guardar",
    unsave: "Quitar de guardados",
    more: "Más opciones",
    view: "Abrir conversación",
    remove: "Retirar publicación",
    empty: "Aquí empieza algo bueno.",
    emptyBody:
      "No hay publicaciones para esta selección. Prueba otro tema o comparte la primera.",
    emptyFollowing: "Sigue a alguien para empezar.",
    emptyFollowingBody:
      "Sus publicaciones aparecerán aquí, en orden de llegada.",
    emptySaved: "Tus ideas favoritas, a mano.",
    emptySavedBody:
      "Guarda una publicación y podrás volver a ella cuando quieras.",
    offline: "No pudimos cargar las publicaciones.",
    offlineBody:
      "Comprueba tu conexión y vuelve a intentarlo. Si continúa, avisa al responsable del entorno.",
    retry: "Reintentar",
    loadMore: "Ver más publicaciones",
    loading: "Cargando",
    accountTitle: "Qué bueno verte.",
    accountIntro:
      "Usa el correo y la contraseña que elegiste al crear tu cuenta.",
    registerTitle: "Tu próxima conversación empieza aquí.",
    registerIntro: "Tus datos reales son privados. Tú decides qué compartir.",
    email: "Correo electrónico",
    password: "Contraseña",
    firstName: "Nombres reales",
    lastName: "Apellidos reales",
    username: "Nombre de usuario",
    birthDate: "Fecha de nacimiento",
    passwordHint: "Usa al menos 15 caracteres. Puedes usar una frase.",
    terms: "Soy mayor de 18 años y acepto las normas de BuzzUp.",
    cancel: "Cancelar",
    close: "Cerrar",
    public: "Público",
    followers: "Seguidores",
    audience: "Quién puede verlo",
    topic: "Categoría",
    content: "Contenido de la publicación",
    draft: "Borrador guardado en este navegador",
    noAccount: "¿Primera vez aquí?",
    hasAccount: "¿Ya tienes cuenta?",
    checkEmail: "Confirma tu correo para continuar.",
    confirmationRequestTitle: "Sobre tu correo de confirmación",
    confirmationRequestBody:
      "El enlace solo se envía a cuentas pendientes de confirmar. Si ya confirmaste tu correo, entra con tu contraseña. Si la olvidaste, elige «Recuperar contraseña».",
    confirmationRecoverAction: "Recuperar contraseña",
    checkEmailSmtp:
      "Si la dirección corresponde a una cuenta pendiente, recibirá un enlace de BuzzUp. Revisa también spam. El envío puede tardar unos minutos; puedes solicitar otro enlace después de un minuto.",
    resendConfirmation: "Reenviar confirmación",
    resendHelp:
      "Introduce tu correo. Si tienes una cuenta pendiente de confirmar, te enviaremos otro enlace. Si ya está confirmada, entra con tu contraseña.",
    checkEmailBody:
      "En esta edición de desarrollo, tu enlace está en la bandeja local. Pídelo al responsable del entorno para confirmar tu cuenta.",
    profileSettings: "Tu perfil, a tu manera.",
    bio: "Biografía",
    showName: "Mostrar mi nombre real en el perfil y las publicaciones",
    privateNote:
      "Tus datos personales solo los ves tú mientras mantengas esta opción desactivada.",
    saveChanges: "Guardar cambios",
    signout: "Cerrar sesión",
    conversation: "La conversación",
    firstReply: "Sé la primera persona en responder.",
    replyPlaceholder: "Añade tu punto de vista…",
    linked: "Enlace copiado",
    published: "Publicación compartida",
    updated: "Cambios guardados",
    withdrawConfirm: "¿Retirar esta publicación? Dejará de estar disponible.",
    communityNote: "Estamos construyendo BuzzUp, conversación a conversación.",
    privacy: "Privacidad desde el principio",
    privacyBody: "Tu nombre real no se muestra hasta que tú lo decidas.",
    norms: "Normas de convivencia",
    confirmTitle: "Confirma tu correo.",
    confirmAction: "Confirmar mi cuenta",
    confirmed: "Cuenta confirmada. Ya puedes entrar.",
    confirmError: "Este enlace no es válido o ha caducado.",
    back: "Volver a BuzzUp",
    statusGeneral: "Contenido general",
    restrictedNote:
      "El acceso a contenido sensible se habilitará cuando sus controles estén preparados.",
    theme: "Cambiar tema",
    language: "Change language to English",
    feedView: "Vista del feed",
    comfortable: "Vista cómoda",
    compact: "Vista compacta",
    refresh: "Actualizar publicaciones",
    backTop: "Volver al inicio",
    readMore: "Leer más",
    readLess: "Leer menos",
  },
  en: {
    tagline: "What moves you brings us together.",
    forYou: "For you",
    following: "Following",
    saved: "Saved",
    profile: "My profile",
    discover: "Your world, a little closer.",
    subheading: "Ideas, people and conversations worth discovering.",
    search: "Find something you care about",
    publish: "Post",
    write: "What would you like to share?",
    create: "Create a post",
    signin: "Sign in",
    signup: "Create account",
    join: "Find your people.",
    joinBody:
      "Share a thought, discover a different perspective and start a good conversation.",
    joinCta: "Join BuzzUp",
    topics: "Follow your curiosity",
    people: "People to discover",
    follow: "Follow",
    unfollow: "Unfollow",
    signinToReply: "Sign in to reply",
    all: "All",
    technology: "Technology",
    design: "Design",
    culture: "Culture",
    life: "Everyday life",
    general: "Conversations",
    sample: "Sample content",
    local: "Development edition",
    localBody:
      "Sample accounts are labelled. Your posts are saved to the local database.",
    reply: "Reply",
    share: "Copy link",
    like: "Like",
    save: "Save",
    unsave: "Remove from saved",
    more: "More options",
    view: "Open conversation",
    remove: "Withdraw post",
    empty: "Something good starts here.",
    emptyBody:
      "No posts match this selection. Try another topic or share the first one.",
    emptyFollowing: "Follow someone to get started.",
    emptyFollowingBody: "Their posts will appear here, in chronological order.",
    emptySaved: "Your favourite ideas, close by.",
    emptySavedBody: "Save a post to come back to it whenever you like.",
    offline: "We couldn't load the posts.",
    offlineBody:
      "Check your connection and try again. If it continues, contact the environment administrator.",
    retry: "Try again",
    loadMore: "Load more posts",
    loading: "Loading",
    accountTitle: "Good to see you.",
    accountIntro:
      "Use the email and password you chose when creating your account.",
    registerTitle: "Your next conversation starts here.",
    registerIntro:
      "Your real information is private. You choose what to share.",
    email: "Email address",
    password: "Password",
    firstName: "Real first name",
    lastName: "Real last name",
    username: "Username",
    birthDate: "Date of birth",
    passwordHint: "Use at least 15 characters. A phrase works well.",
    terms: "I'm at least 18 and accept the BuzzUp guidelines.",
    cancel: "Cancel",
    close: "Close",
    public: "Public",
    followers: "Followers",
    audience: "Who can see this",
    topic: "Category",
    content: "Post content",
    draft: "Draft saved in this browser",
    noAccount: "New here?",
    hasAccount: "Already have an account?",
    checkEmail: "Confirm your email to continue.",
    confirmationRequestTitle: "About your confirmation email",
    confirmationRequestBody:
      "A link is only sent to accounts awaiting confirmation. If you already confirmed your email, sign in with your password. If you forgot it, choose “Reset password”.",
    confirmationRecoverAction: "Reset password",
    checkEmailSmtp:
      "If the address belongs to an account awaiting confirmation, it will receive a BuzzUp link. Check spam too. Delivery can take a few minutes; you can request another link after one minute.",
    resendConfirmation: "Resend confirmation",
    resendHelp:
      "Enter your email. If your account is awaiting confirmation, we will send another link. If it is already confirmed, sign in with your password.",
    checkEmailBody:
      "In this development edition, your link is in the local mailbox. Ask the environment administrator for it to confirm your account.",
    profileSettings: "Your profile, your way.",
    bio: "Bio",
    showName: "Show my real name on my profile and posts",
    privateNote:
      "Only you can see your personal information while this option is off.",
    saveChanges: "Save changes",
    signout: "Sign out",
    conversation: "The conversation",
    firstReply: "Be the first to reply.",
    replyPlaceholder: "Add your perspective…",
    linked: "Link copied",
    published: "Post shared",
    updated: "Changes saved",
    withdrawConfirm: "Withdraw this post? It will no longer be available.",
    communityNote: "Building BuzzUp, one conversation at a time.",
    privacy: "Private from the start",
    privacyBody: "Your real name stays hidden until you decide to share it.",
    norms: "Community guidelines",
    confirmTitle: "Confirm your email.",
    confirmAction: "Confirm my account",
    confirmed: "Account confirmed. You can now sign in.",
    confirmError: "This link is invalid or has expired.",
    back: "Back to BuzzUp",
    statusGeneral: "General content",
    restrictedNote:
      "Sensitive categories will be available when their access controls are ready.",
    theme: "Change theme",
    language: "Cambiar idioma a español",
    feedView: "Feed view",
    comfortable: "Comfortable view",
    compact: "Compact view",
    refresh: "Refresh posts",
    backTop: "Back to top",
    readMore: "Read more",
    readLess: "Read less",
  },
} satisfies Record<"es" | "en", Record<string, string>>;
export function copy(locale: Locale) {
  return translateRecord(locale, dictionary.en, dictionary.es);
}
const errors: Record<"es" | "en", Record<string, string>> = {
  es: {
    login_throttled:
      "Hubo demasiados intentos. Espera 15 minutos o recupera tu contraseña.",
    account_suspended:
      "Esta cuenta está suspendida por incumplir las normas. Escribe a soporte si crees que es un error.",
    account_deletion_pending:
      "Esta cuenta está pendiente de eliminarse. Entra con tu contraseña para conservarla.",
    passkey_not_allowed:
      "Esta cuenta no puede entrar ahora con una passkey. Usa tu correo y contraseña para ver el motivo.",
    confirmation_password:
      "Esa contraseña no es la del registro. Revísala o crea una nueva desde este enlace.",
    confirmation_invalid:
      "Este enlace ya se usó, no es válido o ha caducado. Solicita uno nuevo.",
    registration_paused:
      "Ahora mismo no se pueden crear cuentas. Inténtalo de nuevo más tarde.",
    uploads_paused:
      "La subida de archivos está en pausa. Puedes publicar solo texto o intentarlo más tarde.",
    publishing_paused:
      "Publicar y comentar está en pausa. Tu borrador sigue aquí; inténtalo más tarde.",
    username_reserved:
      "Ese nombre está reservado para el equipo de BuzzUp. Elige otro.",
    daily_post_limit:
      "Llegaste al límite de publicaciones de hoy. Podrás publicar de nuevo mañana.",
    media_queue_full:
      "Hay varios archivos preparándose. Espera un momento y vuelve a subirlo.",
    media_daily_quota:
      "Llegaste al límite de archivos de hoy. Podrás subir más mañana.",
    media_account_quota:
      "Tu cuenta llegó a su espacio máximo. Retira publicaciones con archivos para liberar espacio.",
    media_storage_full:
      "No queda espacio para archivos nuevos. Puedes publicar solo texto o intentarlo más tarde.",
    request_invalid:
      "Hay un dato que no podemos leer. Revisa lo que escribiste y vuelve a intentarlo.",
    last_admin:
      "Eres la única persona que administra BuzzUp. Asigna a otra antes de eliminar tu cuenta.",
    report_target_unavailable: "Este contenido ya no está disponible.",
    report_own_content: "No puedes denunciar tu propio contenido.",
    report_details_invalid: "Los detalles admiten hasta 1000 caracteres.",
    report_invalid: "Elige un motivo para continuar.",
    cannot_block_self: "No puedes bloquear tu propia cuenta.",
    profile_unavailable: "Este perfil no está disponible.",
    moderator_required: "Esta sección es solo para el equipo de moderación.",
    moderator_two_factor_required:
      "Activa la verificación en dos pasos para poder moderar.",
    moderator_protected:
      "No puedes suspender tu cuenta ni la de alguien del equipo de moderación.",
    moderation_note_required:
      "Escribe el motivo de la decisión, con hasta 1000 caracteres.",
    moderation_action_invalid:
      "Esa acción no se puede aplicar ahora. Actualiza la página y revisa el estado.",
    topic_invalid:
      "Escribe una categoría de 2 a 40 caracteres: letras, números, espacios o guiones.",
    hashtags_limit:
      "Puedes añadir hasta 20 hashtags distintos en una publicación.",
    crop_invalid:
      "El recorte no es válido. Ajusta de nuevo la imagen y vuelve a intentarlo.",
    post_title_invalid:
      "El título puede tener hasta 200 caracteres. También puedes dejarlo vacío.",
    post_changed:
      "Esta publicación cambió en otra ventana. Tu borrador sigue aquí. Carga la versión actual antes de volver a editarla.",
    profile_changed:
      "El perfil cambió en otra ventana. Vuelve a abrir el editor para revisar los cambios.",
    profile_details_invalid:
      "Revisa los datos del perfil: hasta 10 intereses de 30 caracteres y los límites indicados en cada campo.",
    phone_invalid:
      "Escribe el teléfono con + y el código de país, sin espacios. Ejemplo: +573001234567.",
    website_invalid:
      "Escribe un sitio web completo que empiece por https:// o http://.",
    security_proof_invalid:
      "La contraseña actual no es correcta. Revísala e inténtalo de nuevo.",
    security_code_invalid:
      "El código no es válido o ya se usó. Usa el código actual del autenticador o uno de recuperación sin usar.",
    security_change_failed:
      "No pudimos guardar el cambio de seguridad. Vuelve a revisar su estado antes de reintentar.",
    passkey_invalid:
      "No pudimos verificar la passkey. Inténtalo de nuevo desde el dispositivo donde la registraste.",
    passkey_limit:
      "Ya tienes 10 passkeys. Elimina una antes de registrar otra.",
    two_factor_already_enabled:
      "El autenticador ya está activo. Revisa la sección de seguridad.",
    two_factor_not_enabled:
      "Activa primero el autenticador para generar códigos de recuperación.",
    two_factor_expired:
      "Este intento de acceso caducó. Vuelve a entrar con tu correo y contraseña.",
    gif_not_configured:
      "El buscador de GIF todavía no está configurado. Inténtalo más tarde.",
    gif_service_unavailable:
      "No pudimos consultar los GIF. Inténtalo de nuevo en unos minutos.",
    gif_rate_limited:
      "El proveedor de GIF limitó temporalmente las consultas. Espera e inténtalo de nuevo.",
    gif_unavailable: "Este GIF ya no está disponible. Busca y elige otro.",
    gif_invalid:
      "Este GIF no es válido. Vuelve a seleccionarlo en el buscador.",
    gif_selection_conflict:
      "Elige un GIF o adjunta imágenes/vídeo al comentario.",

    media_invalid:
      "No pudimos leer ese archivo. Elige una imagen JPEG, PNG o WebP, un GIF de hasta 15 segundos o un vídeo MP4/WebM.",
    media_dimensions_invalid:
      "La imagen es demasiado grande en píxeles. Redúcela a un máximo de 16 megapíxeles y vuelve a subirla.",
    media_too_large:
      "El archivo supera el tamaño permitido: imágenes y GIF hasta 8 MB; vídeos hasta 50 MB.",
    media_unavailable:
      "Este archivo no está disponible o no tienes permiso para adjuntarlo. Vuelve a seleccionarlo.",
    media_processor_unavailable:
      "El servicio para preparar archivos no está disponible. El administrador debe revisar su configuración.",
    media_processing_timeout:
      "Preparar el archivo tardó demasiado. Prueba con un archivo más pequeño o inténtalo de nuevo.",
    media_upload_unavailable:
      "No pudimos completar la subida. Comprueba que BuzzUp siga en ejecución e inténtalo de nuevo. Tu texto sigue guardado.",
    video_duration_invalid:
      "El vídeo debe durar hasta 3 minutos; los GIF, hasta 15 segundos. Elige un archivo más corto.",
    agreements_required:
      "Revisa y acepta los acuerdos de BuzzUp antes de subir archivos o interactuar.",
    agreements_outdated:
      "Los acuerdos se actualizaron. Revisa la versión actual para continuar.",
    consent_required: "Marca los cuatro acuerdos obligatorios para continuar.",
    reply_body_invalid:
      "Escribe un comentario de hasta 3 000 caracteres o adjunta una imagen, vídeo o GIF.",
    comment_changed:
      "Este comentario cambió. Actualiza la conversación antes de editarlo de nuevo.",
    comment_unavailable:
      "Este comentario ya no está disponible. Actualiza la conversación.",
    comment_depth_limit:
      "Este hilo alcanzó su límite de respuestas. Responde a un comentario anterior.",
    idempotency_conflict:
      "Esta acción ya se procesó con otros datos. Actualiza la sección antes de intentarlo de nuevo.",
    not_owner: "Solo el autor puede realizar este cambio.",
    rate_limited:
      "Has realizado varios intentos seguidos. Espera un minuto y vuelve a intentarlo.",

    service_unavailable: "No pudimos conectar. Inténtalo de nuevo.",
    session_required: "Entra para continuar.",
    login_invalid:
      "Revisa el correo y la contraseña. Si no la recuerdas, puedes recuperar el acceso.",
    account_locked:
      "El acceso está bloqueado temporalmente por varios intentos. Espera unos minutos o recupera tu contraseña.",
    reset_invalid:
      "Este enlace ya se usó, no es válido o ha caducado. Solicita uno nuevo.",
    email_confirmation_required: "Confirma tu correo antes de entrar.",
    registration_unavailable:
      "No pudimos registrar esos datos. Si ya usaste este correo, intenta entrar o reenviar la confirmación. También puedes probar otro usuario.",
    username_unavailable: "Ese nombre de usuario ya está ocupado. Elige otro.",
    username_invalid:
      "Usa entre 3 y 24 letras, números, puntos o guiones bajos. Empieza y termina con letra o número.",
    adult_account_required:
      "BuzzUp está dirigido a personas mayores de 18 años.",
    password_length: "Usa entre 15 y 128 caracteres.",
    terms_required: "Acepta las normas para continuar.",
    email_invalid: "Revisa el correo electrónico.",
    name_invalid: "Revisa tus nombres y apellidos.",
    csrf_invalid: "La sesión cambió. Vuelve a intentarlo.",
    post_body_invalid: "Escribe entre 1 y 10 000 caracteres.",
    post_unavailable: "Esta publicación no está disponible.",
    bio_too_long: "La biografía admite hasta 280 caracteres.",
    restricted_content_not_enabled:
      "Esta categoría todavía no está habilitada.",
  },
  en: {
    login_throttled:
      "There were too many attempts. Wait 15 minutes or reset your password.",
    account_suspended:
      "This account is suspended for breaking the guidelines. Contact support if you think this is a mistake.",
    account_deletion_pending:
      "This account is scheduled for deletion. Sign in with your password to keep it.",
    passkey_not_allowed:
      "This account cannot sign in with a passkey right now. Use your email and password to see why.",
    confirmation_password:
      "That is not the password used to register. Check it or set a new one from this link.",
    confirmation_invalid:
      "This link has been used, is invalid or has expired. Request a new one.",
    registration_paused:
      "New accounts cannot be created right now. Try again later.",
    uploads_paused:
      "File uploads are paused. You can post text only or try again later.",
    publishing_paused:
      "Posting and commenting are paused. Your draft is still here; try again later.",
    username_reserved:
      "That name is reserved for the BuzzUp team. Choose another.",
    daily_post_limit:
      "You reached today's post limit. You can post again tomorrow.",
    media_queue_full:
      "Several files are being prepared. Wait a moment and upload it again.",
    media_daily_quota:
      "You reached today's file limit. You can upload more tomorrow.",
    media_account_quota:
      "Your account reached its maximum space. Withdraw posts with files to free some.",
    media_storage_full:
      "There is no space for new files. You can post text only or try again later.",
    request_invalid:
      "Something you entered cannot be read. Check it and try again.",
    last_admin:
      "You are the only BuzzUp administrator. Assign another before deleting your account.",
    report_target_unavailable: "This content is no longer available.",
    report_own_content: "You cannot report your own content.",
    report_details_invalid: "Details can have up to 1,000 characters.",
    report_invalid: "Choose a reason to continue.",
    cannot_block_self: "You cannot block your own account.",
    profile_unavailable: "This profile isn't available.",
    moderator_required: "This section is only for the moderation team.",
    moderator_two_factor_required:
      "Turn on two-step verification to be able to moderate.",
    moderator_protected:
      "You cannot suspend your own account or a moderation team member's.",
    moderation_note_required:
      "Write the reason for the decision, up to 1,000 characters.",
    moderation_action_invalid:
      "That action cannot be applied now. Refresh the page and check the status.",
    topic_invalid:
      "Use a category of 2–40 characters: letters, numbers, spaces or hyphens.",
    hashtags_limit: "You can add up to 20 different hashtags to a post.",
    crop_invalid: "The crop is invalid. Adjust the image and try again.",
    post_title_invalid:
      "The title can have up to 200 characters. You can also leave it blank.",
    post_changed:
      "This post changed in another window. Your draft is still here. Load the latest version before editing it again.",
    profile_changed:
      "The profile changed in another window. Reopen the editor to review it.",
    profile_details_invalid:
      "Check your profile fields: up to 10 interests of 30 characters and the limits shown for each field.",
    phone_invalid:
      "Enter the phone with + and its country code, without spaces. Example: +573001234567.",
    website_invalid:
      "Enter a full website address starting with https:// or http://.",
    security_proof_invalid:
      "Your current password is incorrect. Check it and try again.",
    security_code_invalid:
      "The code is invalid or already used. Use the current authenticator code or an unused recovery code.",
    security_change_failed:
      "We could not save the security change. Check its current state before retrying.",
    passkey_invalid:
      "We could not verify the passkey. Try again using the device where you registered it.",
    passkey_limit:
      "You already have 10 passkeys. Remove one before adding another.",
    two_factor_already_enabled:
      "The authenticator is already enabled. Check security settings.",
    two_factor_not_enabled:
      "Enable the authenticator before generating recovery codes.",
    two_factor_expired:
      "This sign-in attempt expired. Sign in again with your email and password.",
    gif_not_configured:
      "GIF search is not configured yet. Please try again later.",
    gif_service_unavailable:
      "We could not load GIFs. Try again in a few minutes.",
    gif_rate_limited:
      "The GIF provider temporarily limited requests. Wait and try again.",
    gif_unavailable: "This GIF is no longer available. Search for another one.",
    gif_invalid: "This GIF is invalid. Choose it again from search.",
    gif_selection_conflict:
      "Choose a GIF or attach images/video to your comment.",

    media_invalid:
      "We could not read that file. Choose a JPEG, PNG or WebP image, a GIF up to 15 seconds, or an MP4/WebM video.",
    media_dimensions_invalid:
      "This image has too many pixels. Resize it to no more than 16 megapixels and upload it again.",
    media_too_large:
      "This file is too large: images and GIFs up to 8 MB; videos up to 50 MB.",
    media_unavailable:
      "This file is unavailable or you cannot attach it. Select it again.",
    media_processor_unavailable:
      "File processing is unavailable. The administrator needs to check its configuration.",
    media_processing_timeout:
      "Preparing this file took too long. Try a smaller file or try again.",
    media_upload_unavailable:
      "We could not complete the upload. Check that BuzzUp is still running and try again. Your text is still saved.",
    video_duration_invalid:
      "Videos can be up to 3 minutes; GIFs, up to 15 seconds. Choose a shorter file.",
    agreements_required:
      "Review and accept the BuzzUp agreements before uploading or interacting.",
    agreements_outdated:
      "The agreements have changed. Review the current version to continue.",
    consent_required: "Select the four required agreements to continue.",
    reply_body_invalid:
      "Write a comment up to 3,000 characters or attach an image, video or GIF.",
    comment_changed:
      "This comment changed. Refresh the conversation before editing it again.",
    comment_unavailable:
      "This comment is no longer available. Refresh the conversation.",
    comment_depth_limit:
      "This thread reached its reply depth limit. Reply to an earlier comment.",
    idempotency_conflict:
      "This action was processed with different details. Refresh this section before trying again.",
    not_owner: "Only the author can make this change.",
    rate_limited:
      "You have made several attempts. Wait a minute and try again.",

    service_unavailable: "We couldn't connect. Please try again.",
    session_required: "Sign in to continue.",
    login_invalid:
      "Check your email and password. If you cannot remember it, you can recover access.",
    account_locked:
      "Access is temporarily locked after several attempts. Wait a few minutes or reset your password.",
    reset_invalid:
      "This link has been used, is invalid or has expired. Request a new one.",
    email_confirmation_required: "Confirm your email before signing in.",
    registration_unavailable:
      "We couldn't register those details. If you already used this email, try signing in or resending confirmation. You can also try a different username.",
    username_unavailable: "That username is already taken. Choose another.",
    username_invalid:
      "Use 3–24 letters, numbers, dots or underscores. Start and end with a letter or number.",
    adult_account_required: "BuzzUp is for people aged 18 and over.",
    password_length: "Use between 15 and 128 characters.",
    terms_required: "Accept the guidelines to continue.",
    email_invalid: "Check your email.",
    name_invalid: "Check your first and last names.",
    csrf_invalid: "Your session changed. Please try again.",
    post_body_invalid: "Write between 1 and 10,000 characters.",
    post_unavailable: "This post isn't available.",
    bio_too_long: "Your bio can have up to 280 characters.",
    restricted_content_not_enabled: "This category isn't enabled yet.",
  },
};
export function errorText(error: unknown, locale: Locale) {
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "service_unavailable";
  return message(
    locale,
    errors.en[code] ?? errors.en.service_unavailable,
    errors.es[code] ?? errors.es.service_unavailable,
  );
}
