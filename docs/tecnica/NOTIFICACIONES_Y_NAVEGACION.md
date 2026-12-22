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

NotificationCenter/Results separan filtros y paginación, vacíos/carga/error, lectura y enlaces. Marcar leído revalida contador/listas; si falla, conserva el aviso y no navega. Apertura de actividad lleva a /u/username o /post/id?comment=id manteniendo locale. Cada instancia de consulta empieza con la primera página. La actualización usa eventos SSE autenticados, revalidación al enfocar y BroadcastChannel efímero para acciones locales entre pestañas. No hay sondeo de 30 segundos. No se implementa web push ni SignalR en este incremento. Los clientes pueden conservar una proyección anterior hasta la siguiente lectura; la entrega del recurso sigue revalidando acceso en servidor.

InlinePhotoCarousel muestra una sola imagen, con fondo desenfocado de la misma fuente/poster, contain delante, flechas, puntos y contador. No hay autoplay. Soporta teclado y gesto horizontal, sin abrir el visor cuando el gesto cambia de foto. MediaGallery conserva el índice al abrir el visor y el permiso de acceso a medios. Los vídeos/reels no se duplican para crear fondos. El difuminado no es control de acceso o moderación.

## Validación y límites

La entrega anterior validó 86 pruebas de backend en PostgreSQL real, incluidas cuatro de eventos/idempotencia/concurrencia, propiedad/CSRF, privacidad y revocación, preferencias y paginación. Validación de navegador con API real en una base aislada, tres cuentas sintéticas, cuatro imágenes y cinco avisos. Se probaron visor, teclado/gestos, errores 503 de lectura conjunta/logout, reintento, contador entre pestañas, preferencia al recargar y guest401. ES/EN, escritorio/móvil320/390 y claro/oscuro.

La generación se prueba a partir de la migración, sin inventar historial previo. Agrupación de actividad por lotes, categorías de suscripción fina, menciones, web push, correo social y entrega SignalR quedan fuera de este incremento. Se depende del control de permisos actualmente implementado en Eligible; no se afirma que existan bloqueos o moderación de producción aún pendientes.

## Tiempo real (2026-12-15)

Application define INotificationEvents (invalidaciones Ready/Changed/Reconnecting) e INotificationStreamSession (sesión aún válida). Infrastructure implementa NotificationEventBroker, PostgresNotificationListener y NotificationStreamSession. La API mantiene un endpoint independiente GET /api/v1/me/notifications/events: el destinatario sale de claims; no acepta identificadores de cuenta del cliente. Exige cookie autenticada, valida Origin cuando está presente y permite hasta 16 conexiones concurrentes por cuenta, sin cola.

La migración 20261215204902_NotificationRealtimeSignals agrega una función y triggers PostgreSQL para Notifications y cambios de fuente, relación, privacidad pública, preferencia o sesión que invalidan su proyección. NOTIFY solo contiene el UUID del destinatario, nunca nombres, correo, contenido, credenciales o tokens. Se entrega después del commit; un rollback no publica. PostgreSQL puede coalescer señales repetidas de una transacción. La fila de actividad sigue siendo durable; la señal es efímera y no pretende entrega exactamente una vez. No se añade dependencia de JavaScript ni un segundo almacén.

El listener usa una conexión Npgsql dedicada sin pooling, keepalive de 15 s, LISTEN buzzup_activity y WaitAsync. Al fallar reconecta con espera acotada2–15 s y notifica Reconnecting; al volver solicita Ready a todos sus suscriptores para recuperar actividad desde la API. El broker usa canales de capacidad 1 con coalescencia y elimina suscriptores al cancelar. Varias instancias de API pueden escuchar la misma base: PostgreSQL entrega a cada listener; no se exige afinidad de sesión del navegador.

SSE emite ready, changed, reconnecting y session-ended con data:{}; heartbeat como comentario cada 10 s; retry de 2000 ms y rotación cada 10 min. Antes de cada señal/heartbeat se vuelven a comprobar status activo, security stamp y caducidad del ticket. Un sello cambiado corta esa conexión; la validación de cookie HTTP sigue siendo responsabilidad de Identity. Una sesión que cierra desde el menú comunica el cambio a las otras pestañas. No se concede acceso por recibir eventos: cada snapshot de notificaciones y cada recurso conserva autorización actual.

La respuesta deshabilita buffering y usa text/event-stream, X-Accel-Buffering:no y Cache-Control:no-cache,no-store,no-transform. Un OnStarting temprano restaura no-transform después del middleware de cookies, que sustituye cabeceras de caché; esto evita que Next comprima y retenga los eventos. Se verificó el transporte a través del rewrite real de Next, no solo la API directa. Para otro proxy de despliegue hay que conservar streaming, deshabilitar buffering y ajustar tiempos de espera; esta entrega no despliega producción.

useNotificationStream abre EventSource same-origin y lo cierra al desmontar/cambiar cuenta. Si el navegador deja la conexión CLOSED ante un error HTTP, se crea otra con espera acotada2–15 s; el estado CONNECTING conserva el reintento nativo sin duplicarlo. Los temporizadores se cancelan al cerrar sesión/desmontar. Ready/Changed disparan una invalidación local por accountId; no retransmiten eventos del servidor a BroadcastChannel. useActivityRefresh agrupa ráfagas, revalida tras 60 ms en reposo y limita a una carga/segundo durante actividad sostenida, sin temporizador de sondeo. Las señales que llegan durante una petición provocan otra carga después. Results revalida su mutate de SWRInfinite y todas las páginas cargadas para no conservar páginas privadas o cursores obsoletos. Se recupera el snapshot al reconectar; la latencia depende de red/carga y no se garantiza un SLA. No se certifica capacidad de producción o pestañas ilimitadas.

## Panel y selectores

Sheet incorpora layout notifications, con título/filtros/estado fijos y un único contenedor notification-scroll. La lista no tiene un segundo límite de altura. Las acciones conservan un espacio estable al cambiar de sin leer a leído, con estado pendiente, errores/reintento y foco de recuperación si desaparece una fila del filtro. Estilos dedicados en notifications.css, adaptados al tema y móvil.

SelectField conserva Radix para foco, typeahead, teclado y selección. Se retiraron ScrollUp/DownButton porque su aparición cambiaba el viewport entre 292 y 266 px al iniciar el desplazamiento. El viewport ahora mantiene altura, muestra barra fina y contiene el overscroll. El cambio es compartido por todos los selectores, incluido idiomas, y respeta selección con End/Enter/Escape.

## Evidencia de validación

La suite completa pasó 90/90 en Release con PostgreSQL real durante esta entrega. Las cuatro pruebas nuevas cubren transporte autenticado/origen/sello de sesión, señales solo tras commit y ausencia tras rollback, reconexión al terminar la conexión LISTEN de la base aislada, y aislamiento/coalescencia/cancelación del broker. Después de los últimos ajustes de cabeceras y de la prueba de aislamiento se repitió ese conjunto de cuatro pruebas.

Navegador Chromium con API/base separadas y cuentas sintéticas: aviso recibido en 451 ms, lista abierta actualizada, privacidad del nombre actualizada, paginación de 28 elementos, lectura estable, error503 de lectura/reintento, desconexión/recuperación, lectura y logout entre pestañas. Conexión real a través de Next durante 30 s: tres heartbeats, sin compresión y cero lecturas periódicas de notificaciones. Ráfaga sostenida de 12 comentarios: contador 1→13 con actualizaciones intermedias y seis solicitudes de snapshot, sin esperar a que cesara la actividad.

ES/EN, claro/oscuro, viewports 320/390 y paisaje844×390. Se midió una altura estable del selector al usar rueda hacia ambos extremos, sin desplazar la página de fondo; End/Home/Enter/Escape y selección de japonés/español se comprobaron. Las primeras aserciones móviles se hicieron durante la animación de apertura; se corrigió la espera de la prueba y la geometría final quedó dentro del viewport. Una respuesta 503 al abrir SSE se simuló por separado con Playwright: reapertura automática en 2092 ms y nueva lectura del snapshot, sin errores JavaScript de página. Ese último escenario usa respuestas controladas; la entrega/privacidad principal se verificó con PostgreSQL real. La regla de cierre de EventSource ante respuestas no 200 se documenta en el [modelo de procesamiento de HTML](https://html.spec.whatwg.org/multipage/server-sent-events.html#processing-model).

La compilación Next, TypeScript, ESLint, Prettier, verificación de 679 mensajes/8 locales y la regresión contra diálogos nativos pasaron. Los archivos nuevos de web están incluidos en la solución Visual Studio. No se afirma certificación de otros navegadores, dispositivos físicos o capacidad de producción. Reiniciar la API de desarrollo aplica la nueva migración; los procesos de prueba y su base aislada se cerraron sin migrar la base principal.
