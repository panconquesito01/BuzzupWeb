# BuzzUp reglas funcionales

Estado: propuesta funcional detallada. Aplican las decisiones confirmadas y pendientes de [alcance](00_DECISIONES_Y_ALCANCE.md). Los límites numéricos de este documento son valores iniciales propuestos, configurables por versión y sujetos a presupuesto/pruebas.

## Catálogo único de límites

| Clave | Valor propuesto | Tratamiento al superar |
| --- | --- | --- |
| `username` | 3–24 caracteres ASCII: letras, números, punto y guion bajo; inicio/final alfanumérico | Error junto al campo; nombres reservados excluidos |
| `display_name` | 1–60 grafemas Unicode | Contador y validación idéntica en servidor |
| `bio` | 280 grafemas | Conservar borrador y explicar el límite |
| `post_text` | 10 000 grafemas | Editor conserva texto; no truncar silenciosamente |
| `comment_text` | 3 000 grafemas | Igual validación que el editor principal |
| `message_text` | 5 000 grafemas | No dividir ni enviar parcialmente sin decisión del usuario |
| `image_count` | Hasta 10 por publicación | Rechazar selección extra sin perder las anteriores |
| `image_upload` | 15 MiB por imagen; máximo 50 megapíxeles decodificados | 413 por bytes; 422 por formato/dimensiones |
| `video_upload` | 1 vídeo, 250 MiB y 180 segundos inicialmente | Capacidad activada con pipeline completo |
| `audio_upload` | 1 audio, 25 MiB y 600 segundos | Mismos controles de formato, duración y procesamiento |
| `post_attachments` | Álbum de imágenes o un vídeo o un audio o una encuesta | Evitar combinaciones incompletas en la primera versión |
| `poll` | 2–4 opciones; 80 grafemas/opción; 1 hora–7 días | La fecha de cierre la valida el servidor |
| `tags_mentions` | Hasta 5 etiquetas y 10 menciones por post | Informar y no notificar a cuentas no resueltas |
| `profile_links` | 3 enlaces HTTPS | No permitir esquemas ejecutables |
| `page_size` | 20 por defecto; máximo 50 | Normalizar máximo documentado |
| `pinned_posts` | 3 por perfil | Pedir cuál reemplazar |
| `draft_save` | Debounce de 1 segundo; al perder foco; estado de guardado visible | Reintento y copia local sin sobrescribir una versión nueva |

Los grafemas representan caracteres percibidos: un emoji compuesto no se parte. Se usan algoritmos compatibles en frontend/backend y pruebas con Unicode. Límites de tamaño se calculan sobre bytes reales; no se confía en metadatos del navegador. Rate limits se definen en seguridad, separados de tamaños editoriales.

## Identidad y cuenta

**AUTH-01 Registro.** Pedir correo, contraseña, nombres reales privados, fecha de nacimiento privada o flujo de edad aplicable, username y aceptación de versiones de normas/privacidad. País declarado es una propuesta pendiente de finalidad y mercado; no pedir dirección, teléfono o documento para completar un perfil general sin una necesidad definida. La fecha declarada no equivale a edad verificada. No habilitar funciones incompatibles con el estado de edad. El nombre visible deriva del username cuando el propietario oculta sus nombres reales.

Estados: `pending_email`, `active`, `limited`, `suspended`, `deletion_requested`, `deleted`. Una restricción debe identificar capacidades bloqueadas y su expiración; no usar un único booleano para todas las sanciones.

**AUTH-02 Verificación y recuperación.** Enlaces de un uso, con expiración y respuestas que eviten revelar si existe una cuenta. Cambiar el correo exige reautenticación y confirmación; el anterior sigue activo hasta completar. Recuperar contraseña revoca sesiones según la política de seguridad y avisa por canal seguro. Un enlace consumido no se reutiliza.

**AUTH-03 Sesiones.** Lista de dispositivos aproximados y última actividad, cierre individual o de todas las demás sesiones. No afirmar localización exacta. Cambio de contraseña, recuperación y suspensión invalidan credenciales según alcance. Moderadores requieren MFA antes de entrar a operación.

**AUTH-04 Desactivación y borrado.** Diferenciar pausa reversible y solicitud de eliminación. Antes de borrar, explicar efectos sobre posts, mensajes, comunidades administradas y retención necesaria. Transferir comunidades sin sustituto o archivarlas según regla. La exportación/borrado se ejecuta como trabajo autenticado y auditable; no publicar enlaces de descarga permanentes.

Aceptación: registro válido y duplicado; expiración y reutilización de enlaces; cambio de correo interrumpido; cierre remoto; usuario suspendido con sesión abierta; solicitud de borrado repetida.

## Perfil y privacidad

**PRO-01 Identidad y presentación.** Registrar nombres reales e información verdadera; mantenerlos en un registro privado separado del username. Usuario público único normalizado sin distinguir mayúsculas; nombre admite Unicode y caracteres de distintas escrituras. Cada dato de perfil tiene su opción de visibilidad; nombre real oculto por defecto y presentación mediante username. Cuando un campo está oculto no aparece en respuestas públicas, menciones, búsqueda, notificaciones ni vistas previas. Bloquear controles invisibles peligrosos e impersonación contextual sin rechazar alfabetos completos. Una insignia de pago, edad y autenticidad son conceptos separados.

**PRO-02 Edición.** El propietario puede editar sus datos personales. Datos declarados y datos verificados se versionan por separado: editar no convierte una declaración nueva en verificada. Cambios de nombre/fecha relevante pueden invalidar comprobaciones dependientes y pedir una nueva verificación, con explicación. Vista previa de avatar/portada y recorte reversible. Fallo al guardar conserva el formulario. Cambio de usuario propuesto: una vez cada 30 días, con alias temporal protegido y política de reutilización pendiente.

**PRO-03 Privado.** Perfil público expone únicamente campos permitidos. Cuenta privada muestra una cabecera mínima y requiere solicitud para seguir. Hacer privado limita el acceso efectivo a posts propios según matriz. Volver a público no amplía automáticamente una audiencia elegida como privada. Revisar caché, búsqueda, OG y respuestas en posts públicos.

**PRO-04 Idioma.** Preferencia ES/EN independiente de los idiomas del contenido. Zona horaria configurable, fechas formateadas localmente; fecha exacta disponible además del tiempo relativo. Cumpleaños y resultados de verificación nunca aparecen en perfil por defecto.

## Relaciones

**REL-01 Seguir.** Una relación única por par; no seguirse a sí mismo. Público: activar al confirmar servidor. Privado: `pending` hasta aprobar; retirar una solicitud no notifica de nuevo. Desseguir quita acceso derivado inmediatamente. La operación repetida conserva resultado, sin duplicar contadores.

**REL-02 Bloquear.** Bloqueo corta seguimientos y solicitudes en ambas direcciones, impide mensajes y nuevas interacciones y filtra descubrimiento autenticado. Revoca suscripciones de tiempo real y acceso a medios protegidos. Desbloquear no restaura vínculos. Una cuenta no puede usar citas/colecciones para eludirlo. Contenido público podría verse fuera de la sesión: la interfaz no promete invisibilidad total en Internet.

**REL-03 Silenciar.** Control privado de feed y/o avisos; no altera permisos de lectura ni informa al silenciado. Permitir plazo temporal y permanente. Cuenta bloqueada tiene prioridad sobre silenciada.

Aceptación: dos clics simultáneos; bloquear tras enviar solicitud; post ya abierto al perder acceso; desbloquear; perfil privado antes público; contadores convergen sin valores negativos.

## Publicaciones

**POST-01 Composición.** Texto, audiencia, adjuntos, etiqueta sensible y comunidad opcional. Antes de publicar se explica quién podrá verlo. Texto solo o contenido con adjuntos es válido; espacios solos no. Normalizar para comparación sin alterar arbitrariamente contenido del usuario. Tratar texto como datos: sin HTML arbitrario ejecutable.

**POST-02 Borradores.** Guardado automático con versión. Cerrar un editor con cambios sin guardar avisa; un borrador confirmado puede cerrarse sin alarma. Dos pestañas detectan conflicto y ofrecen conservar ambas versiones. Archivos no referenciados expiran mediante limpieza, sin eliminar un archivo de una publicación publicada.

**POST-03 Publicar.** Idempotencia por intento; medios propiedad del autor y `ready`; permisos de comunidad; clasificación elegible. `processing` y `pending_review` muestran una confirmación distinta de publicado. La publicación de material explícito depende del flujo de contenido adulto. La API devuelve estado real, no éxito ficticio.

**POST-04 Editar.** Propietario o actuación de moderación específica; control de versión. Editar contenido sensible puede exigir nueva revisión. Se muestra indicador de edición. No conservar el material editado visible si introduce un riesgo pendiente de revisión. El historial de moderación queda separado del historial público.

**POST-05 Retirar.** Confirmación y resultado claro; ocultar en feed, perfiles, búsqueda, citas y medios autorizados. Respuestas de otras personas conservan un marcador de contexto cuando proceda y no el texto retirado. Copias externas no se pueden revocar. Reindexación asíncrona no debe permitir leer un objeto retirado por API.

**POST-06 Audiencia.** Opciones iniciales: público y seguidores; comunidad usa la audiencia de la comunidad. No permitir que una audiencia más amplia contradiga una cuenta privada. Reducir audiencia invalida accesos; ampliar requiere confirmación explícita. El servidor recalcula elegibilidad en cada lectura relevante.

**POST-07 Encuesta.** Una respuesta por usuario, con cambio permitido antes de cerrar como propuesta. El autor no modifica preguntas/opciones después del primer voto. Cierre basado en reloj del servidor. La interfaz distingue voto local pendiente y confirmado. Resultados no revelan la opción individual.

## Interacción y conversación

**INT-01 Like.** Un like por persona/post; activar/desactivar idempotente; respuesta optimista con reversión. El contador puede actualizarse asíncronamente sin controlar acceso. No autogenerar avisos de la acción propia.

**INT-02 Respuestas.** Conversación mediante `parent_id`, profundidad de presentación propuesta de tres niveles, con enlace al hilo completo. No borrar respuestas ajenas al borrar el post padre sin política. Autor puede restringir respuestas futuras; esto no transforma respuestas existentes en infracciones. Moderación tiene capacidades separadas.

**INT-03 Republicar y citar.** Republicación enlaza al original y nunca copia medios privados a público. Cita incorpora texto propio y referencia, con acceso al original revalidado. Un original retirado o restringido muestra un marcador genérico sin conservar título o miniatura filtrados. Controles de quien puede citar: propuesta a validar.

**INT-04 Menciones.** Resolver a ID al publicar; no reasignar a otra persona cuando cambia el usuario. Respetar bloqueo y preferencias; una mención no concede permiso de lectura. No enviar aviso al escribir el borrador.

**INT-05 Compartir.** Copiar URL y Web Share donde exista; alternativa siempre accesible. El enlace no concede permisos y no descarga automáticamente contenido. Contenido adulto no genera preview explícita externa.

## Feeds y búsqueda

**FEED-01 Siguiendo.** Cronológico por fecha de publicación más ID para desempate. Retener cursor estable; no insertar novedades encima del punto de lectura. Botón «Hay publicaciones nuevas». Excluir borradores, pendientes, retirados, bloqueos y contenido no elegible.

**FEED-02 Para ti.** Mezcla inicial propuesta: intereses declarados, relaciones y diversidad. Las ponderaciones serán configurables y se evaluarán; no se inventa una fórmula ganadora. Acción «Por qué lo veo», «Me interesa menos», ocultar autor/tema y restablecer intereses. El contenido sexual explícito puede participar en el feed solo de una cuenta habilitada para su categoría/mercado que lo haya activado voluntariamente. El generador de candidatos y la API filtran antes de entregar cuerpo/medios. Preferencias por categoría y una acción para desactivar sin alterar las demás preferencias.

**FEED-03 Recuperación.** Cuenta nueva, cero seguidos, final de resultados y fallo parcial tienen estados distintos. Mantener publicaciones ya cargadas si falla la siguiente página. Deduplicar por ID al cambiar cursores. La virtualización no debe romper foco, búsqueda en página ni lectura asistida.

**SEARCH-01 Buscar.** Pestañas personas, publicaciones, comunidades y temas. URL con consulta y filtros; consultas privadas no se publican. Debounce propuesto 300 ms; cancelar peticiones anteriores y descartar respuestas obsoletas. Búsqueda sensible aplica la misma autorización que el feed. No mostrar recuentos de objetos privados a quien no puede verlos.

## Comunidades

**COM-01 Crear.** Solo cuentas con una suscripción que incluya la capacidad pueden crear. Nombre único, descripción, idioma, tema, reglas y clasificación. Comprobación antiabuso y restricciones de creación según edad de cuenta/capacidad operativa. Participar puede ser gratuito y ser moderador no exige comprar el rol. Propietario puede delegar y transferir propiedad mediante aceptación del receptor elegible. Vencimiento del plan no borra comunidad, miembros ni contenido: se aplica la política de degradación de monetización.

**COM-02 Tipos.** Pública: lectura pública elegible y membresía para publicar. Restringida: lectura pública elegible, publicación autorizada por moderadores. Privada por invitación: etapa posterior, sin descubrimiento ni previews públicas. Clasificación adulta restringe toda la comunidad antes de entregar títulos/medios que la revelen.

**COM-03 Gobierno.** Reglas locales no relajan normas globales. Moderador puede retirar del espacio y limitar membresía; no suspende globalmente una cuenta. Salir de comunidad no borra automáticamente publicaciones. Archivar deshabilita nuevas publicaciones sin borrar historial legítimo.

## Guardados, mensajes y avisos

**SAVE-01 Colecciones.** Privadas inicialmente. Guardar el ID no permite leer un post cuya audiencia cambió. Nombre, reordenación, eliminar colección y quitar guardado son operaciones independientes; eliminar colección no borra publicación.

**MSG-01 Contacto.** Opciones nadie, seguidos y solicitudes. Nueva conversación desde post incluye una referencia autorizada, no una copia permanente. Hasta aceptar solicitud: propuesta de un mensaje de texto y sin adjuntos. No activar material explícito en mensajes privados en beta sin especificación y revisión adicionales.

**MSG-02 Entrega.** ID de cliente para deduplicar; persistencia antes de `sent`; entrega y lectura son estados distintos. Reconexión recupera por secuencia. Borrar conversación en un dispositivo no equivale a borrar para el receptor. Borrado para todos y edición temporal: decisiones posteriores, no botones vacíos.

**NOT-01 Notificaciones.** Likes y seguimientos agrupables; respuestas/menciones con contexto. No mostrar contenido perdido por permisos. Separar avisos sociales de seguridad/moderación. Preferencias por categoría/canal; correo de seguridad esencial no se oculta bajo un interruptor de marketing. Marcar leído es idempotente; contador coherente entre pestañas.

## Extensiones preservadas

Portafolios, productos, carrito, pedidos, pagos y Studio se conservan en el roadmap de Magic4rt4, fuera de la salida social inicial. Ningún botón de compra aparece funcional hasta validar proveedor compatible, inventario, conciliación, soporte y política de contenido. Historias, directo, llamadas, grupos y monetización tendrán casos de uso y controles propios antes de activarse.
