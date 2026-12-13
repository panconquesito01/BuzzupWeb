# Edición de publicaciones y experiencia del feed

## Alcance implementado

El autor puede editar texto, hashtags, categoría, audiencia, selección de archivos, GIF de GIPHY, permisos de descarga y condición de reel. El acceso aparece en los tres puntos del feed, perfil y resumen del visor. Una edición conserva ID, autor, fecha original, comentarios, likes, guardados y republicaciones; no crea una segunda publicación. Se muestran la marca «editado» y la fecha de última edición. La edición de una publicación de cambio de avatar/portada no cambia la imagen actual del perfil.

Se mantienen los límites existentes: cuatro imágenes o un vídeo; GIF de catálogo independiente de archivos; reel con un vídeo de hasta 90 segundos. La clasificación continúa en General mientras las capacidades sensibles siguen pendientes. La edición no constituye una nueva aprobación de contenido restringido.

## Decisiones derivadas de la revisión

| Situación | Comportamiento |
| --- | --- |
| Falta texto o un GIF después de publicar | Editar sobre la publicación existente; editor precargado. |
| La selección no cambió | Guardar cambios deshabilitado. |
| Error de red o proveedor | Conservar texto, selección y requestId para reintentar mientras el editor siga abierto. |
| Cerrar con cambios | Diálogo de confirmación de BuzzUp; cancelar devuelve el foco y conserva el borrador. |
| Guardado o subida en curso | Bloquear envío duplicado, modificación y cierre del editor. |
| Otra ventana editó, retiró o cambió permisos de descarga | Concurrencia por Revision; no sobrescribir silenciosamente. |
| Conflicto de revisión | Mensaje localizado, borrador conservado y Cargar versión actual con confirmación de descarte. |
| Reintento idéntico | Devolver el resultado de la última edición si requestId y contenido coinciden; no incrementar revisión ni duplicar el evento. |
| Mismo requestId con otro contenido | Rechazar con idempotency_conflict. |
| Nueva edición posterior | Un requestId antiguo ya no garantiza reejecución; se comprueba la versión y no se recuperan revisiones antiguas. |
| Mantener el GIF validado anteriormente | Permitir editar texto aunque el proveedor esté caído; cambiar GIF requiere validación. |
| Retirar un archivo | Desvincularlo de esta publicación; entrega protegida recalcula acceso. No borrar automáticamente el archivo físico. |
| Público a seguidores | API, feed ajeno, republicaciones y medios comprueban permisos actuales. Copias que alguien ya guardó fuera de BuzzUp no se revocan. |
| Cambio de categoría, etiquetas o GIF | Actualizar proyecciones y revalidar las tendencias públicas de BuzzUp. |

## Arquitectura

- Domain/Publishing/Post aplica autoría, retirada, revisión, validación del texto/tema/audiencia y actualización de metadatos. Withdraw y ChangeDownloads incrementan la misma revisión para competir correctamente con ediciones.
- Application/Publishing/EditPostUseCase valida la selección, propiedad y propósito de archivos, combinaciones, descripción accesible y proveedor. El puerto IPostEditor contiene solo las operaciones de persistencia necesarias.
- Infrastructure/Publishing/PostEditor actualiza adjuntos, posiciones, hashtags, descripciones y un evento PostEdited.v1 en la misma operación SaveChanges de EF Core. La transacción automática revierte el conjunto ante concurrencia o restricción única.
- Los adjuntos conservados se actualizan por diferencia, sin insertar de nuevo enlaces existentes. La restricción única de MediaId impide vincular un archivo a dos publicaciones.
- Solo se pueden conservar medios Avatar/Cover que ya estaban vinculados al propio post; no adjuntar arbitrariamente imágenes de perfil u otros propósitos. Los nuevos adjuntos deben ser propios y de propósito Post.
- El evento usa ID/revisión, sin copiar texto privado ni URLs de proveedor. Este incremento no incorpora un consumidor nuevo, notificaciones ni revisión histórica pública.

La migración EditablePosts añade Revision (0 para filas existentes), UpdatedAt y LastEditRequestId. El DTO público añade revision y updatedAt; LastEditRequestId permanece interno. Se mantienen las dependencias Domain → ninguna infraestructura, Application → Domain y adaptadores → Application.

## Contrato HTTP

PUT /api/v1/posts/{id} requiere sesión, CSRF y acuerdos vigentes. El cuerpo incluye requestId, revision, body, topic, audience, mediaIds, gifId, allowDownloads, isReel y mediaDescriptions [{ id, alt }]. La respuesta 200 contiene el PostView vigente. No se acepta cambiar autor, ID o clasificación a través de este contrato.

Errores estables: not_owner 403, post_unavailable/media_unavailable 404, post_changed/idempotency_conflict 409; validaciones 400 y proveedor indisponible 503. No se deben silenciar conflictos como éxitos.

## Frontend y composición

ComposeForm admite initialPost y reutiliza el mismo selector de categoría, hashtags, GIF y subida. El borrador de edición permanece en memoria del editor y no reemplaza el borrador de una nueva publicación. Al cerrar y confirmar el descarte se pierde; no existe recuperación de ediciones tras cerrar pestaña/recargar. Las descripciones de archivo viajan en el PUT atómico; no se actualizan antes de que se valide la revisión.

EditPostDialog coordina cierre, confirmación, carga de versión actual y foco con Sheet/Radix. PostMenu y PostActions separan las opciones y las interacciones de la tarjeta. Sheet permite capas de edición/confirmación por encima del visor y por debajo del selector GIF; onClosed coordina el cierre secuencial para que la confirmación no robe el foco restaurado por el editor. Los estados de cambios/carga se notifican de forma síncrona desde los eventos del formulario. Los diálogos de GIF y confirmación se abren como hijos modales con foco y scroll propios. Al cerrar la edición se vuelve al activador del menú; el visor padre y su borrador de comentarios permanecen montados.

postEditPatch reemplaza solo el contenido editable. No congela contadores ni estados de interacción en el objeto guardado. Una revisión del servidor más reciente prevalece sobre la modificación local anterior. Los overrides del feed siguen incluyendo la identidad de la sesión en su clave.

## Dirección visual

Se mantienen Source Sans 3/Sora y los tokens de BuzzUp: canvas #f4f6fb, superficie #ffffff, texto #18243d, secundario #626f85 y acento #3455f5, con equivalentes oscuros existentes. La jerarquía es autor/fecha, categoría, descripción, archivos y acciones. No se añaden animaciones continuas ni un sistema de colores paralelo.

Los archivos se centran en una superficie contenida; se conserva su proporción y el visor ya disponible. Las acciones se agrupan como botones compactos con números y etiquetas donde caben; en móvil prima el icono con nombre accesible. Compartir y guardar mantienen su función diferenciada. El menú incorpora iconos funcionales y separa la retirada con color de acción destructiva. No muestra reportes o funciones sin backend.

Los estilos están en post-experience.css. Se mantienen los controles de vídeo existentes, navegación de archivos, tema oscuro, reduced motion y el comportamiento de likes.

## Verificación

PostEditingApiTests usa PostgreSQL real y cubre persistencia, conservación de interacciones, etiquetas, reintentos, dos ediciones simultáneas, retirada concurrente, propiedad, CSRF, acuerdos, límites, propósito de archivos, rollback de adjuntos/descripciones y revocación por audiencia. Los detalles y resultados observados de la ejecución se registran en .agents/validation-report.json.

La validación de navegador usa cuentas sintéticas y correo Local en una base aislada. Comprueba edición en feed/perfil/visor, GIF real, uploads procesados, fallo inyectado, conflicto real entre revisiones, confirmación, teclado y escritorio/móvil ES/EN. No se certifica universalmente cada navegador o dispositivo físico.
