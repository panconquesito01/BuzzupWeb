# Actividad social, cuenta y carrusel

Implementado el 15 de diciembre de 2026 en el monolito hexagonal existente.

## Persistencia y transacciones

SocialNotification vive en Domain: destinatario, actor, tipo, recurso origen, post/comentario opcional, createdAt y readAt. La fábrica omite avisos propios. Application define INotificationStore y DTOs explícitos; NotificationStore implementa lectura/lectura individual/lectura conjunta/preferencia en Infrastructure. La API exige sesión y CSRF para mutaciones y aplica el límite activity de 240 peticiones/minuto por cuenta.

SocialNotificationWriter agrega filas al mismo DbContext que sigue, da like, comenta o republica. SocialStore/ConversationStore guardan fuente y aviso en el mismo SaveChanges/transacción. Los índices únicos de fuente y (RecipientId,ActorId,Kind,EntityId) evitan duplicados concurrentes; un fallo de esa transacción revierte ambos. Los reintentos de comentario conservan la idempotencia existente. No hay envío externo desde este escritor ni una segunda transacción posterior a la interacción. No se hace backfill histórico.

Undo no borra físicamente los avisos. La lectura exige que la relación/like/repost siga existiendo o que el comentario no esté retirado. Volver a activar una relación existente conserva el primer aviso y su estado de lectura; no lo vuelve a subir como nueva actividad. En respuestas se avisa al dueño del post y al autor del comentario padre si son personas distintas; se omite al actor. Las muestras del feed no generan avisos de post/comentario al operador de la muestra.

La migración 20261215201235_SocialActivityNotifications crea Notifications y sus índices. No referencia Post/Reply con FK para retener los identificadores del evento; el filtro impide exponer recursos retirados o ausentes. Destinatario y actor referencian Profiles con borrado en cascada. Se reutiliza AspNetUsers.InAppNotifications (default true) como preferencia de generación. Desactivar no borra ni oculta el historial anterior.

## Privacidad y acceso

Todos los métodos reciben el actor obtenido de ClaimsPrincipal; ningún destinatario se acepta del cuerpo/query. La consulta filtra por RecipientId y por actor activo. Posts y comentarios pasan por la política actual SocialStore.Eligible; una republicación además exige que la publicación siga siendo pública. Ocultar el nombre real cambia la proyección porque username/nombre/avatar se consultan al leer, sin guardar snapshots personales o texto de contenido en el aviso. No incluye correo, fecha de nacimiento ni extractos del post/comentario.

Marcar un aviso ajeno/inexistente/no elegible devuelve notification_unavailable/404. La lectura es idempotente. Read-all actualiza avisos elegibles y sin leer al ejecutar la sentencia, sin cambiar los de otra cuenta. Actividad creada después permanece sin leer. Cursor opaco con destinatario, filtro unread, UTC e ID; cambiar cuenta/filtro invalida el cursor. Páginas de 20 con orden estable createdAt/UUID.

## Interfaz

AccountControls es compartido por SocialApp y RouteShell: NotificationBell y AccountMenu tienen claves distintas por cuenta. El menú ofrece perfil, configuración, guardados y logout con ref de bloqueo, error/reintento, Escape/exterior, foco y navegación por flechas/Inicio/Fin. Logout limpia el estado de cuenta y cachés de notificaciones. El header móvil evita que acciones y marca se solapen.

NotificationCenter/Results separan filtros y paginación, vacíos/carga/error, lectura y enlaces. Marcar leído revalida contador/listas; si falla, conserva el aviso y no navega. Apertura de actividad lleva a /u/username o /post/id?comment=id manteniendo locale. Cada instancia de consulta empieza con la primera página. Hay sondeo cada 30 segundos mientras visible, revalidación al enfocar y BroadcastChannel efímero para otras pestañas de la misma cuenta. No hay SignalR/push ni garantía de actualización instantánea. Los clientes pueden conservar una proyección anterior hasta la siguiente lectura; la entrega del recurso sigue revalidando acceso en servidor.

InlinePhotoCarousel muestra una sola imagen, con fondo desenfocado de la misma fuente/poster, contain delante, flechas, puntos y contador. No hay autoplay. Soporta teclado y gesto horizontal, sin abrir el visor cuando el gesto cambia de foto. MediaGallery conserva el índice al abrir el visor y el permiso de acceso a medios. Los vídeos/reels no se duplican para crear fondos. El difuminado no es control de acceso o moderación.

## Validación y límites

86 pruebas de backend en PostgreSQL real, incluidas cuatro nuevas de eventos/idempotencia/concurrencia, propiedad/CSRF, privacidad y revocación, preferencias y paginación. Validación de navegador con API real en una base aislada, tres cuentas sintéticas, cuatro imágenes y cinco avisos. Se probaron visor, teclado/gestos, errores 503 de lectura conjunta/logout, reintento, contador entre pestañas, preferencia al recargar y guest401. ES/EN, escritorio/móvil320/390 y claro/oscuro.

La generación se prueba a partir de la migración, sin inventar historial previo. Agrupación de actividad por lotes, categorías de suscripción fina, menciones, web push, correo social y entrega SignalR quedan fuera de este incremento. Se depende del control de permisos actualmente implementado en Eligible; no se afirma que existan bloqueos o moderación de producción aún pendientes.
