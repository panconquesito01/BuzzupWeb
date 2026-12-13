# Comentarios, fotos y título opcional

## Decisiones de producto

El título es general para la publicación, opcional y separado tanto de la descripción del post como del texto alternativo de cada archivo. Se muestra en negrita y con jerarquía de encabezado antes del cuerpo y los archivos. Su límite es 200 caracteres; una cadena vacía conserva el comportamiento anterior. Se puede editar o quitar posteriormente. El título cuenta como contenido si se publica sin descripción ni archivos; no se permite una publicación completamente vacía.

La búsqueda de texto incluye el título. Los hashtags continúan extrayéndose de la descripción, sin cambiar silenciosamente el contrato del editor de etiquetas. El título se trata como texto plano, sin HTML ni formato arbitrario.

## Comentarios y respuestas

CommentItem separa identidad/fecha, insignia del autor de la publicación, contexto de respuesta, contenido y acciones. Editar/eliminar se encuentran en los tres puntos; la API sigue siendo quien autoriza autor y propietario de la publicación. Los rieles de respuestas limitan la sangría adicional en móvil. El límite de profundidad sigue siendo tres, definido por el backend. En el visor móvil con foto, el hilo participa en el desplazamiento exterior y el composer permanece sticky abajo, evitando una subventana de comentarios mínima. El diseño existente de Reels no se modifica con esa regla.

Me gusta, Responder y Compartir mantienen etiquetas visibles; los nombres accesibles distinguen comentar de compartir la publicación. El encabezado muestra el conteo activo del PostView, no una cifra inventada a partir de páginas cargadas. Las respuestas se pueden plegar manteniendo su DOM y el borrador de edición. El contador del control de plegado representa hijos directos cargados, no todas las páginas pendientes.

Responder muestra el destinatario y un fragmento del comentario. Los borradores siguen separados por cuenta, publicación y padre. La eliminación usa una confirmación Sheet/Radix; cancelar no modifica nada. Eliminar un padre conserva las respuestas y la marca de eliminado. Escape cierra los menús de compartir/opciones antes de cerrar el visor: Sheet evita la propagación de esa acción de cierre cuando hay un menú abierto.

Los permisos, CSRF, revisión del comentario y lecturas de medios no se sustituyen por lógica visual. No se han añadido ordenamientos locales presentados como rankings globales ni votos negativos.

## Previsualización y edición de fotos

MediaUploader muestra cada imagen completa con object-fit:contain, dimensiones y Editar foto. La vista de 120px con recorte visual se sustituye por un marco de altura adaptable. Texto alternativo identifica la descripción accesible y no actúa como título/caption del post.

PhotoEditor ofrece Original, 1:1, 4:5 y 16:9; giro en pasos de 90°, zoom de 1× a 3×, arrastre con ratón/táctil o flechas del teclado, brillo y contraste (60–140%) y Restablecer. No modifica GIF ni vídeo. Cancelar mantiene el archivo anterior. Cerrar la pestaña no conserva ajustes que no se hayan aplicado.

La geometría y exportación viven en lib/photo-edit.ts; use-photo-editor gestiona origen, URLs temporales, guardado y errores; media-upload comparte el envío existente. Se utiliza canvas del navegador para generar WebP con calidad 0.92, sin ampliar la resolución de la selección y con máximo de 2048px por lado. El resultado vuelve a pasar por la API y validaciones reales de imagen. No se modifica una fila de archivo existente ni se omite el control de propósito/propiedad.

Aplicar cambios sube un nuevo archivo y reemplaza la referencia del borrador solo después de la respuesta satisfactoria. Mientras el editor está abierto o guarda, se bloquea el envío del formulario padre. Ante fallo se conservan foto anterior, selección y ajustes para reintentar. El foco vuelve al botón Editar foto correspondiente tras cancelar o aplicar.

Las selecciones locales conservan su origen y ajustes durante la vida del uploader, lo que permite reabrir y restablecer antes de abandonar el editor. Las URLs blob se revocan al desmontar; solicitudes activas se cancelan. Tras recargar o volver a editar una publicación, el origen es la versión guardada que entrega la API; no existe historial de originales ni reversión ilimitada. Los archivos reemplazados se desvinculan según el caso de uso de publicación; no se borran físicamente aquí.

ResizeObserver se conecta al montar el nodo del portal mediante callback ref, de modo que escritorio/móvil midan el área real. La previsualización y exportación usan la misma rotación, escala, desplazamiento y filtros. Los campos range tienen nombres accesibles explícitos; los output no sustituyen la etiqueta del control.

## Persistencia del título

La migración OptionalPostTitles añade Posts.Title como varchar(200), no nulo con valor inicial vacío para filas existentes. CreatePostRequest, EditPostRequest y PostView incluyen el campo; Domain valida longitud y normaliza espacios externos. Reintentos de publicación y edición comparan también el título. El control Revision de la edición y la transacción existente cubren el cambio junto con archivos y descripción.

ComposeForm conserva el título en borradores versión 4 y sigue leyendo versiones 2/3 sin exigir el campo. postEditPatch incluye title y no sobrescribe contadores. No cambia el API de correo, documentos legales o clasificación de contenido.

## Validación y límites

PostTitleApiTests comprueba título ausente, vacío, solo título, búsqueda, edición, límites, autoría y reintentos usando PostgreSQL real. La suite y las comprobaciones de navegador observadas se registran en .agents/validation-report.json. Se usan cuentas, correo Local e imágenes geométricas sintéticas en una base aislada.

La revisión de navegador cubre publicación/edición real, proporciones de exportación, teclado/táctil, cancelación/fallo/reintento, comentarios anidados, enlaces y foco. Es validación enfocada de Chromium; no certifica todos los dispositivos ni la disponibilidad futura de archivos/proveedor. El procesamiento exige soporte moderno de canvas, filtros y Pointer Events.
