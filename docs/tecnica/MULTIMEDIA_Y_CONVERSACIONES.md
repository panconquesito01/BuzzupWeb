# Multimedia y conversaciones

Estado: desarrollo local, 9 de diciembre de 2026. Complementa la [arquitectura](ARQUITECTURA_Y_DESARROLLO.md) y la [guía de uso](../usuario/GUIA_DE_USO.md).

## Responsabilidades

- `MediaAsset` distingue imagen, vídeo y GIF normalizado; el propósito separa publicación, avatar, portada y comentario. `Reply` conserva revisión, borrado, presencia de medios y elección de descarga.
- `MediaService` coordina procesamiento y persistencia mediante `IMediaFiles`/`IMediaAssetStore`. `LocalMediaFiles` inspecciona las firmas y metadatos y ejecuta FFmpeg/ffprobe sin shell, con argumentos separados, límites y cancelación. Los nombres aportados por clientes no se usan como rutas.
- `ConversationUseCases` valida acceso a la publicación, propietario/propósito de cada adjunto, agrupación, profundidad, idempotencia y concurrencia. `ConversationStore` guarda comentario y vínculos en el mismo `SaveChanges`; la restricción única evita reutilizar un archivo en otros comentarios y el reintento compara los identificadores ordenados.
- `MediaAssetStore` reevalúa audiencia, retirada de la publicación, borrado del comentario y permiso de descarga en cada lectura. Las proyecciones de comentarios eliminados no exponen identidad ni adjuntos. El propietario del archivo conserva acceso a su propio recurso pendiente.
- En la web, `SitePreferences`, `PrimaryNavigation` y `RouteShell` comparten la navegación y preferencias. `Conversation` compone escenario y discusión; `ReelsPage` mantiene solo un vídeo/conversación activos; `MediaUploader`, `CommentComposer`, `MediaOptions` y `VideoPlayer` tienen responsabilidades independientes.

## Carga y formatos

`POST /api/v1/media/uploads` exige cuenta, acuerdos vigentes, CSRF y límite de frecuencia. La ruta Next de ese mismo nombre transmite multipart por streaming a la API con cookie y token CSRF, sin reconstruir archivos ni publicar el origen interno. Acota el flujo a 55 MB y devuelve un error específico si no puede alcanzar el servicio. La API mantiene la decisión de autorización y los límites individuales. El cliente conserva el borrador tras un fallo y evita enviar mientras termina la carga.

Se admiten JPEG/PNG/WebP hasta 8 MB; vídeo MP4/WebM hasta 50 MB y 180 segundos; GIF locales de la entrega anterior hasta 8 MB y 15 segundos. Dimensiones de entrada: máximo 8192 por eje y 16 777 216 píxeles. La validación inspecciona bytes y metadatos: el MIME/extensión del navegador no concede confianza. Imágenes se normalizan a WebP (hasta 2048 por eje); vídeos a H.264/AAC MP4 (hasta 1280 por eje) con póster JPEG. Los GIF se normalizan a MP4 silencioso con bucle en el cliente; el contrato devuelve `kind: gif` para distinguirlos. Se retiran metadatos con FFmpeg. El resultado está limitado a 75 MB y se cancelan procesos propios al agotar su tiempo o cancelar el request.

FFmpeg y ffprobe deben estar disponibles para el proceso que inicia Visual Studio, o configurados por rutas absolutas mediante `Media:FFmpeg` / `Media:FFprobe` en User Secrets. No guardar rutas personales ni credenciales SMTP en código. `media_processor_unavailable`, `media_processing_timeout`, `media_invalid`, `media_dimensions_invalid`, `media_too_large`, `video_duration_invalid` y `agreements_required` tienen mensajes ES/EN diferenciados; un rechazo de archivo o acuerdos no se presenta como un fallo de conexión.

## Comentarios y entrega protegida

`CreateComment` añade `mediaIds` (hasta cuatro imágenes o un vídeo/GIF) y `allowDownloads` (false por defecto). Se permite cuerpo vacío únicamente con medios validados. Los adjuntos deben pertenecer al actor y tener propósito Comment; no pueden emplearse como portada o medio de una publicación. Editar el cuerpo no sustituye sus archivos. La eliminación conserva un marcador para el hilo y revoca la entrega a otros lectores. Las descargas siguen la elección del autor del comentario y la audiencia de la publicación contenedora.

`CommentMediaAttachments` agrega dos columnas booleanas con default false y la tabla de vínculos. Es aditiva: no reemplaza ni borra comentarios anteriores. En Development se aplica al reiniciar la API con la inicialización habitual. Lecturas y descargas se sirven por los endpoints protegidos `/media/{id}` y `/media/{id}/poster`, sin caché compartida; los MP4 admiten solicitudes Range.

## Presentación y reproducción

El visor de publicaciones divide multimedia y discusión en escritorio, conserva foco/Escape con Radix y se apila en móvil. Reels usa un marco 9:16 con ajuste contain, por lo que no distorsiona ni fuerza recortes. Solo se monta una conversación activa. La reproducción visible y el cambio de pestaña se controlan con IntersectionObserver/visibilitychange; reducir movimiento impide autoplay y mantiene la reproducción manual. Los controles propios permiten pausa, sonido, búsqueda y pantalla completa. Las opciones de archivo van en tres puntos; ocultar controles no sustituye la autorización del servidor.

La proporción de referencia coincide con el formato vertical descrito en la [guía de Meta para Reels](https://business-auth.facebook.com/business/ads-guide/update/image/instagram-reels/outcome-engagement/post). El diseño de BuzzUp conserva su marca y sus propias decisiones de navegación.

## Verificación y límites

La suite usa PostgreSQL temporal y correo Local. Incluye procesamiento real de PNG/GIF/MP4, cargas por encima del antiguo límite general, Range, reintentos concurrentes, propósito/propietario incorrectos, acceso perdido al dejar de seguir, retirada y borrado. Las comprobaciones de navegador emplean una base temporal aislada y muestras no explícitas.

Para un segundo servidor local, `BUZZUP_NEXT_DIST_DIR` permite una carpeta dedicada `.next-*`, y `API_ORIGIN` elige la API temporal. Las carpetas generadas están excluidas de Git/lint/formato. No apuntar distDir a una carpeta con datos ajenos. No detener el Next de Visual Studio para ejecutar verificaciones aisladas.

GIPHY está integrado como catálogo de GIF. No hay CDN propio, escalado adaptativo, antivirus, moderación automatizada ni limpieza periódica de cargas abandonadas. Las condiciones de operación pública del proveedor y la retención efectiva siguen pendientes. La API sigue rechazando Production y las categorías restringidas permanecen deshabilitadas. La autorización de descarga no evita capturas o copias una vez que alguien puede visualizar un archivo.


## Buscador GIPHY

El botón GIF abre un selector con sugerencias de búsqueda, consultas de hasta 50 caracteres, carga adicional, cancelación de consultas anteriores, estados de error y atribución. Ya no abre un archivo del dispositivo. Cada comentario admite un GIF de catálogo o un conjunto de adjuntos locales. La búsqueda y las rendiciones se consultan directamente desde el navegador, siguiendo la [guía de API](https://developers.giphy.com/docs/api/quick-start-guide/). No se descargan ni copian archivos GIPHY a la carpeta de medios ni se persisten respuestas/URLs del proveedor en los borradores.

`CreateComment.GifId` es un identificador alfanumérico limitado a 100 caracteres. `IGifCatalog` valida la publicación; `GiphyCatalog` comprueba metadatos frescos por ID y acepta únicamente tipo gif con rating g/pg. Esta comprobación es independiente de la búsqueda del cliente y no devuelve su respuesta ni sus URLs. Tiene tiempo acotado, tamaño limitado y redirecciones deshabilitadas. Los logs de ese HttpClient se retiran para evitar URLs con claves. Un reintento ya publicado no depende de que el proveedor siga disponible. Un comentario eliminado omite su GifId.

La migración `CatalogGifComments` añade solo una columna nullable a Replies. Los GIF subidos en la entrega anterior siguen siendo archivos locales existentes; el nuevo selector utiliza exclusivamente IDs de catálogo. `CatalogGif` vuelve a consultar el ID para mostrar una rendición fresca y valida los dominios HTTPS permitidos; una respuesta ausente o por encima del rating permitido no se representa.

Configuración local (no guardar la clave real en Git):

```powershell
dotnet user-secrets set "Gifs:Giphy:WebApiKey" "<CLAVE_API_WEB>" --id BuzzUp.Api-local-development
```

Usar una clave de **API para Web/JavaScript**, no una clave de SDK React Native. Esta es una clave de cliente Web y por diseño llega al navegador mediante `/api/v1/gifs/config`; no es una credencial de autenticación de BuzzUp y no debe reutilizarse como secreto de servidor. SMTP y otras credenciales privadas nunca se incluyen en ese contrato. La clave entregada por el propietario ya quedó configurada en este equipo. Reiniciar la API al cambiarla; no requiere incorporarla al bundle. Cuotas y aprobación de producción se revisan con GIPHY por separado.

## Un solo reproductor principal

`playback-coordinator.ts` coordina por `data-media-id`, sin estado mutable de usuarios en el servidor. Al abrir un Sheet, pausa los reproductores externos y transfiere tiempo, silencio y volumen al mismo medio del visor cuando sus metadatos están disponibles. Un diálogo abierto bloquea reanudaciones por IntersectionObserver de los vídeos que quedan detrás. Un nuevo vídeo principal pausa los demás; distintos GIF silenciosos pueden animarse dentro de la conversación. Al cerrar, el vídeo del visor se pausa y su posición vuelve al preview, que no se reproduce automáticamente. Los callbacks de carga verifican que el visor siga abierto antes de reproducir.


## Controles y navegación de Reels

`VideoPlayer` administra el elemento multimedia y la reproducción; `VideoControls` presenta controles comunes de BuzzUp en feed, visor, adjuntos y Reels. Ninguno usa controles nativos. Los saltos de ±10 segundos se limitan a 0/duración; la barra usa un input range accesible y estilizado. Pantalla completa refleja `fullscreenchange`; Espacio/K, ←/→, M y F actúan cuando el propio reproductor tiene foco, sin capturar controles de formulario.

El modo Reels es una propiedad explícita desde `Conversation` hacia la galería del escenario. No se hereda por contexto: los GIF y vídeos de los comentarios no reciben controles ni autoplay de Reels. Los GIF permanecen silenciados y solo ofrecen pausa/reanudación de la animación. `playback-coordinator` sigue impidiendo dos vídeos principales simultáneos.

`useReelNavigation` gestiona teclado de la página y rueda no pasiva sobre el escenario. Acumula deltas pequeños y consume una sola navegación por gesto hasta una pausa de 180 ms. Ignora desplazamiento horizontal, zoom y modificadores; no cambia de post al desplazar comentarios, escribir, ajustar rangos, abrir un menú/diálogo ni usar pantalla completa. El bloqueo síncrono evita paginaciones concurrentes. La conversación conserva su borrador por ID. Dentro de conversaciones hay una sola zona de scroll: el hilo interior no tiene límite/scroll propios.

`PlaybackPreferencesProvider` vive en el layout persistente y comparte silencio/sonido entre reproductores; no comparte datos entre peticiones de servidor. La preferencia inicial procede de `serverPreferences` y se hidrata con el mismo valor. `buzzup-sound=on|off` se escribe solo con consentimiento funcional, hasta 180 días, y se elimina al retirarlo. Sin permiso, la elección dura la visita con navegación cliente. No se cambia la preferencia para sortear un bloqueo de autoplay: se ofrece reproducción manual con sonido. El movimiento reducido continúa impidiendo autoplay y permite reproducir manualmente.

La revisión del catálogo legal `2026-12-09.1-draft` documenta la cookie funcional de sonido. El mecanismo existente exige recibo vigente por versión/hash; las cuentas anteriores pueden necesitar revisar los acuerdos en Configuración al reiniciar la API. No se alteran los recibos históricos.


### Composición social del reproductor

`VideoControls` abandona la fila inferior de botones: reproducción/pausa central con saltos laterales, sonido flotante, pantalla completa secundaria y progreso blanco de 2 px en el borde. El thumb aparece al interactuar con el rango. Los adjuntos cortos de comentarios tienen un ajuste compacto que evita superponer controles.

`useVideoControls` separa la visibilidad de la lógica multimedia. La inactividad de 1800 ms oculta los controles secundarios durante reproducción, dejando sonido y progreso; puntero/teclado los recuperan. Pausa, foco de teclado y arrastre mantienen la interfaz visible. El foco dejado por un clic de ratón no bloquea la ocultación; pointerup/cancel de ventana libera el estado de arrastre, incluso si termina fuera. Los temporizadores y listeners se limpian al desmontar. Opacidad 160 ms con `--ease`; sin transición con teclado ni movimiento reducido.

Referencias consultadas: [controles documentados por TikTok](https://developers.tiktok.com/docs/en/embed-player) y [separación de pausa/sonido en Reels](https://www.socialmediatoday.com/news/instagram-adds-ability-to-pause-reels-with-a-single-tap/815150/). La composición y el reproductor son propios de BuzzUp; no se embeben esas plataformas.

## Tamaño de GIF y orden de publicaciones (2026-12-13)

`resolveGif` solicita las dimensiones/rendición original para publicaciones y comentarios; las búsquedas y previews conservan la rendición compacta. `CatalogGif` recibe presentación post/comment/preview y calcula un tamaño sin ampliar por encima de la fuente ni deformar su relación de aspecto. Los límites de altura son640/320/160px respectivamente y el ancho nunca supera al contenedor. Se eliminaron los límites fijos250×180 de la vista publicada. El vídeo animado permanece silencioso y sin controles nativos.

Las tarjetas siguen el orden del DOM: autor, texto, medios/GIF, categoría y acciones. Se retiró el reordenamiento flex que adelantaba medios no etiquetados y arte de muestra. Los lectores de pantalla y la presentación visual coinciden.

ShareMenu expone opcionalmente onRepost/isReposted/repostPending; PostCard solo proporciona la acción cuando Audience es Public. Los handlers existentes conservan la autorización, reversión en error e idempotencia. El menú del perfil acepta un destino discriminado profileUsername en lugar de postId; construye únicamente la ruta pública `/u/{username}`. Copiar/compartir no agrega información privada al enlace. El backend mantiene la prohibición de republicar Followers.

La presentación stage del GIF ocupa el visor y utiliza object-fit: contain en un área flexible, conservando la proporción sin invadir los comentarios de móvil. La pausa sigue disponible y el contenido animado respeta movimiento reducido.

## Visor ampliado y selección de archivos (2026-12-13)

PostCard y SocialPost propagan un índice opcional al abrir MediaGallery; SocialApp/ProfilePage lo guardan en el panel y Conversation lo entrega como initialMediaIndex. Abrir desde comentarios conserva el recorrido habitual; abrir una miniatura comienza en ese archivo. El retorno desde acceso conserva id/índice, sin apilar diálogos. Los cambios de archivo no remontan Conversation ni CommentComposer: el hilo y el borrador permanecen.

useMediaNavigation concentra índice limitado al rango disponible, foco, flechas cuando el foco está en el escenario y deslizamiento táctil de50px con predominio horizontal1.4. Excluye campos editables, controles de vídeo, menús, modificadores y pantalla completa. MediaGallery dibuja superficie contenida, flechas, contador anunciado y miniaturas con aria-current. El escenario usa una columna explícita minmax(0,1fr) para llenar el ancho móvil. Los estilos viven en media-viewer.css y respetan movimiento reducido.

CatalogGif pasa una acción opcional de apertura a VideoPlayer. La superficie GIF tiene un botón accesible con zoom, separado del botón de pausa por orden de capas. El GIF abierto se sigue renderizando en la presentación stage con comentarios. Las URLs/rendiciones y la protección de medios no cambian; no se copian archivos del proveedor. El reproductor de vídeo permanece operativo dentro de la nueva superficie y el coordinador de reproducción pausa el origen.

Esta entrega conserva la regla existente de adjuntos por publicación (varias imágenes o un vídeo; GIF de catálogo independiente). No habilita nuevas combinaciones de archivos ni modifica permisos o contratos de API.

MediaViewerContext ofrece una selección local a CommentItem. Los adjuntos ya autorizados del comentario sustituyen solo la fuente del panel grande, manteniendo el hilo/autor y borrador. Cambiar de colección remonta MediaGallery por clave de comentario/revisión; cambiar su índice conserva la misma colección. Volver a la publicación restaura su índice anterior. El contexto se desmonta con la conversación/identidad; no persiste archivos privados ni crea un segundo Sheet. La superficie permite pan vertical y pinch-zoom del navegador además del gesto horizontal de un dedo.

## Selector GIF y desplazamiento (2026-12-13)

GifPicker usa ahora un Dialog modal de Radix con su overlay y foco propios. El selector anterior se portaba a body como no modal: quedaba fuera del área autorizada por el bloqueo de scroll del diálogo padre. El modal hijo registra su área desplazable y devuelve el foco al botón GIF al cerrar; Escape y clic exterior cierran solo el selector, conservando publicación/comentario.

La cabecera, búsqueda y atribución permanecen fijas; gif-picker-scroll usa min-height:0, overflow-y:auto y overscroll-behavior:contain dentro de filas grid. El panel mide hasta760px, con márgenes del viewport; en móvil usa una hoja de92dvh. Dos columnas móviles y tres de escritorio muestran miniaturas completas con proporción acotada y object-fit:contain. GifResults reparte los resultados en columnas estables por índice, evitando recolocar los anteriores al añadir una página.

useGifSearch separa consulta, paginación y resultados del componente visual. Debounce300ms, AbortController al cambiar consulta/cerrar, clave por idioma/término/página/intento, deduplicación por ID, conservación de resultados/posición durante cargas y fallos, y reintento explícito. nextOffset usa el número real de filas devueltas por GIPHY, no el número de filas que sobrevivieron al filtro. No se cachean respuestas/URLs en almacenamiento persistente.

GifPreview monta una sola previsualización silenciosa por hover/foco y libera la carga al salir. Restaura src/play en cada montaje de efecto para soportar la repetición de efectos de React Strict Mode; captura el elemento al limpiar, pausa, retira src y llama load. Movimiento reducido evita montar el vídeo de preview. La búsqueda conserva sus filtros y las tendencias propias siguen en PopularGifs; no se consultan tendencias externas para llenar la pantalla inicial.

PopularGifs reutiliza GifResults con títulos visuales desactivados y una atribución GIPHY común. Las miniaturas son botones accesibles: seleccionan directamente el ID, cierran la lista y devuelven el foco al activador; no usan CatalogGif/VideoPlayer ni controles de reproducción o botones adicionales. useCatalogGifs resuelve metadatos compactos en paralelo, conserva el orden del ranking público de 24 horas y cancela al cerrar. Mantiene resultados válidos ante fallos parciales y permite reintentar. No cambia el ranking ni persiste URLs; disabled impide adjuntar durante envíos o cuando hay archivos incompatibles. La cuadrícula adapta sus columnas y mantiene un área de scroll independiente.

La edición de texto, GIF y adjuntos de una publicación está descrita en [EDICION_DE_PUBLICACIONES.md](EDICION_DE_PUBLICACIONES.md), incluyendo concurrencia, permisos y actualización atómica de archivos/descripciones.

Para comentarios organizados, edición de fotos y título opcional, consulta [COMENTARIOS_Y_EDICION_DE_FOTOS.md](COMENTARIOS_Y_EDICION_DE_FOTOS.md).
