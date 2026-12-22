# BuzzUp pantallas y recorridos

Aplican [reglas funcionales](01_FUNCIONALIDADES.md). Cada pantalla se entrega en ES/EN y con estados verificables. Las rutas no dependen del idioma en la primera versión: se mantiene una URL estable y la interfaz usa la preferencia. Las páginas públicas podrán adoptar prefijos de idioma mediante una decisión SEO posterior, con redirecciones planificadas.

## Contrato de navegación

La primera implementación fue revisada el 8 de diciembre de 2026: usa navegación de 184 px, columna contextual de 296 px, rail intermedio y barra móvil por debajo de 640 px, además de vistas cómoda/compacta. Consultar las medidas y cortes reales en [SISTEMA_VISUAL.md](../docs/tecnica/SISTEMA_VISUAL.md). El siguiente párrafo y las secciones funcionales describen el objetivo extendido; mensajes/comunidades todavía no aparecen como funciones activas.

Desktop, propuesta desde 1 200 px: navegación lateral de 224 px, columna principal de lectura de 640–720 px y contexto de hasta 320 px. Tablet: rail compacto y una columna. Móvil: columna única y barra inferior; nunca reservar un panel vacío. No usar el breakpoint para inferir capacidades de hover o teclado.

La cabecera contiene búsqueda, crear y acceso a mensajes/avisos. La barra móvil prioriza Inicio, Explorar, Crear, Comunidades y Perfil; guardados y mensajes siguen accesibles desde navegación secundaria. El editor abierto no compite con la barra inferior y respeta teclado/safe areas. Los anchos son tokens propuestos, no una garantía de encaje sin revisión visual.

Los enlaces de contenido son enlaces reales: abrir en pestaña, copiar y usar Atrás funciona. Formularios conservan cambios según borradores; navegar no publica. El foco se mueve al título del destino cuando cambia la página, o vuelve al disparador al cerrar un overlay. Un enlace externo no hereda la sesión.

## Estados comunes

| Estado | Comportamiento visible | Acción |
| --- | --- | --- |
| Carga inicial | Esqueleto de dimensiones reales; encabezado estable | Sin botones que aparenten estar listos |
| Carga adicional | Mantener contenido anterior y progreso al final | Reintento localizado |
| Vacío real | Explicación específica y siguiente paso | Seguir personas, publicar o cambiar filtros |
| Error de red | Contenido previo conservado; aviso junto a lo afectado | Reintentar sin reiniciar todo |
| 401 | Entrada conservando destino seguro | Volver tras autenticar |
| Objeto privado/no disponible | Mensaje genérico que no revele existencia | Volver o solicitar acceso cuando sea visible esa opción |
| Cuenta limitada | Motivo y capacidades afectadas | Consultar resolución/apelar |
| Contenido sensible | Marcador sin imagen, título sensible ni preview filtrada | Comprobar acceso y revelar si corresponde |
| Mantenimiento | Explicación y estado del servicio | Recuperación sin descartar borradores |

## Especificaciones por pantalla

### SCR-01 Presentación y entrada

Mensaje de propósito, acceso, registro y normas. Nada de imágenes adultas, tendencias explícitas o datos privados. La disponibilidad del acceso público se decide por mercado; un mercado que exija una barrera inicial no recibe contenido antes de cumplirla. El retorno después del login solo admite rutas internas validadas.

Registro: campos etiquetados, errores junto a ellos, resumen al enviar si hay varios, mostrar contraseña opcional y pegado/autocompletado permitidos. No borrar campos válidos tras error. Fecha de nacimiento y verificaciones muestran finalidad y visibilidad privada. Normas y aceptación en el idioma elegido.

### SCR-02 Onboarding

Paso 1 idioma/intereses; paso 2 personas/comunidades sugeridas; paso 3 preferencias y resumen. Permitir omitir recomendaciones; acceso adulto restringido no se activa por omitir. Mostrar progreso semántico, Atrás conserva selección y cambiar de idioma no crea otra cuenta. El feed tiene alternativa útil para quien no elige intereses.

### SCR-03 Inicio

Pestañas Para ti/Siguiendo con selección persistida. Editor compacto expande al actuar. Cada post presenta autor, audiencia, fecha, contenido y acciones según permisos. Menú contextual con copiar enlace, guardar, silenciar, bloquear, denunciar y edición propia según situación. Las acciones destructivas nunca están en el lugar de una acción habitual al cambiar estado.

Respuestas resumidas no cargan el hilo completo. Texto largo tiene expandir/contraer que conserva la lectura. Nuevos posts no desplazan. Si un post pierde acceso se reemplaza por un marcador, sin mostrar una respuesta cacheada del cuerpo. El contenido explícito puede aparecer en el feed de cuentas habilitadas que lo hayan activado; una cuenta sin ese consentimiento no recibe cuerpo, título sensible ni URL de medios.

### SCR-04 Editor

Estados: limpio, modificado, guardando, guardado, sin conexión, subiendo, procesando, revisión pendiente y publicado. Botón muestra acción real. Iniciar publicación bloquea doble envío por idempotencia, no por confiar solo en deshabilitarlo.

Orden: autor/audiencia → texto → adjuntos → alternativas accesibles y clasificación → vista previa → publicar. Mostrar contador cerca del límite, carga por archivo, quitar/reordenar y accesos de teclado. Una imagen fallida no obliga a subir de nuevo las correctas. Cambiar comunidad recalcula audiencia y explica el cambio antes de confirmar.

Cerrar: guardado confirmado permite salir; cambios no guardados ofrecen guardar borrador, descartar o continuar. No usar confirmaciones constantes mientras el autoguardado funciona. En conflicto entre pestañas ofrecer recuperar una copia; no sobrescribir silenciosamente.

### SCR-05 Publicación y visor

URL estable con conversación. Imagen ampliada mantiene relación con origen; gesto de cerrar opcional, siempre botón etiquetado. Teclas flecha navegan álbum cuando el foco está en visor; Escape cierra; Tab permanece en diálogo. Fondo inert mientras el diálogo es modal. En móvil zoom nativo funciona y no se secuestra desplazamiento de página.

Respuesta mantiene referencia a autor/contexto; marcador cuando el padre se elimina. Orden de respuestas explícito, por defecto cronológico como propuesta. Cambio de orden no descarta texto escrito. Acción denunciar abre formulario con tipo y motivo; confirmar denuncia devuelve folio y estado de seguimiento, no un aviso ficticio.

### SCR-06 Perfil

Portada, avatar, usuario, nombre, bio, enlaces y relaciones. Pestañas Publicaciones, Respuestas y Medios; Guardados solo en perfil propio y ubicación privada. Fijadas separadas del orden cronológico. Cuentas privadas muestran cabecera mínima y estado de solicitud. No mostrar listas completas, posts, medios o contadores de actividad privada sin permiso.

Editar se divide en perfil público, datos personales privados y configuración de cuenta. Cada campo publicable permite previsualizar cómo lo ve otra persona. Nombres reales ocultos no se filtran en ninguna tarjeta. Avatar sensible no se muestra en espacios generales: propuesta de avatar/portada no explícitos, con material explícito reservado a posts autorizados. La insignia premium explica lo que acredita; no parece verificación de identidad si no la hubo.

### SCR-07 Explorar y búsqueda

Consulta, resultados por tipo y filtros aplicables. Buscar preserva idioma de consulta, con resultados por idioma cuando se elija. Etiquetas de resultados patrocinados, si se incorporan después, se distinguen de orgánicos. Mostrar por qué no hay resultados sin revelar objetos privados. Tendencias solo se habilitan con defensa de manipulación, revisión y reglas para contenido sensible; no equivalen a los términos más enviados sin contexto.

### SCR-08 Comunidades y clubs

Directorio con nombre, descripción, idioma, reglas y membresía. Comunidad: cabecera, publicaciones, información y moderadores. Unirse muestra si la acción es inmediata o solicitud. Antes de primera publicación se presentan reglas locales y globales relevantes.

Club es un espacio configurable con capacidades según plan; pagar no otorga autoridad global. La creación debe distinguir público/restringido/privado, clasificación, propietarios y permisos. Pasar a privado no finge recuperar copias ya públicas. Detalles comerciales de clubs se definen en monetización.

### SCR-09 Mensajes

Dos paneles en desktop, lista y conversación separadas en móvil. No marcar leído solo porque se recibió un socket; el usuario debe tener la conversación activa y visible según regla documentada. Caja de texto persistida por conversación; cambiar de chat no envía ni pierde el borrador.

Solicitud tiene aceptar, rechazar, bloquear y denunciar. Adjuntos solo tras aceptación. Indicadores de envío fallido permiten reintentar con mismo ID. Reanudar trae mensajes desde último cursor, no recrea toda la lista. Estar escribiendo es efímero y no se persiste como mensaje. Texto de notificación genérico cuando la privacidad lo exige.

### SCR-10 Avisos y ajustes

Avisos filtrados en todos, menciones y sistema. Cambiar leído/no leído no es retirar una denuncia. Preferencias por canal y tipo. Ajustes: perfil, cuenta, privacidad, seguridad, contenido sensible, idioma, apariencia, accesibilidad y suscripción. Cada cambio indica guardado o fallo; los sensibles requieren confirmación/reautenticación proporcional.

### SCR-11 Operación

Colas asignables por riesgo, idioma y especialidad. Listado muestra lo mínimo; material sensible oculto hasta acción del revisor autorizado. Vista de caso con contenido acotado, regla, historial, relación de evidencias, acciones permitidas y conflicto de interés. Decidir exige motivo. Dos revisores no se pisan: asignación con vencimiento y control de versión.

Apelación se asigna a otra persona; falta de personal se comunica como pendiente, no se inventa independencia. Buscar usuarios no da acceso libre a sus mensajes. Soporte comercial y moderación tienen permisos distintos.

## Recorridos de referencia

| ID | Inicio y resultado | Casos límite obligatorios |
| --- | --- | --- |
| J01 | Visitante entra, se registra y sigue a una persona | Correo duplicado, enlace vencido, retorno seguro, solicitud privada |
| J02 | Publica álbum y vuelve a encontrarlo | Un archivo falla, cierre de pestaña, red caída, doble clic y conflicto |
| J03 | Abre post, responde y regresa al feed | Atrás, enlace directo, original retirado, permiso revocado |
| J04 | Accede a categoría adulta permitida | Edad no acreditada, proveedor caído, mercado deshabilitado, preferencia desactivada |
| J05 | Publicación explícita entra a revisión y recibe resultado | Participantes/evidencia pendientes, rechazo, corrección y apelación |
| J06 | Bloquea una persona con chat y post abiertos | Suscripciones revocadas, UI actualizada, sin restauración al desbloquear |
| J07 | Compra una suscripción y crea club | Pago pendiente, webhook repetido, plan vencido, no borrar contenido por impago |
| J08 | Reporta y apela | Denuncia repetida, revisión asignada, decisión motivada, apelación por otro revisor |

## Internacionalización

Todos los mensajes usan claves ES/EN con pluralización; no concatenar frases traducidas. Correos, errores, help, normas, moderación y facturación están incluidos. Interfaz y contenido son idiomas independientes. El contenido no se traduce automáticamente sin indicación; traducción futura muestra original y etiqueta.

Formato de fechas, números y monedas por locale; almacenar instantes UTC y zona IANA cuando sea una intención local. No inferir nacionalidad por idioma ni género por nombre. Revisar pseudolocalización, textos un 40 % más largos, nombres con Unicode y mensajes de izquierda a derecha con fragmentos de otras escrituras.

### Perfil público: organización y conexiones implementadas

Cabecera con portada 3:1, avatar, identidad pública, acciones, biografía y metadatos separados; intereses en su propia línea. Contadores de seguidores/seguidos abren listas con búsqueda persistente sobre todos los resultados de esa dirección, paginación y enlaces a perfiles. Limpiar restablece primera página y foco; búsqueda sin coincidencias y lista vacía son estados distintos. Esc/cerrar conserva la restauración de foco de Sheet. Pestañas Todo/Fotos/Vídeos/Republicaciones filtran las publicaciones sin modificar audiencia.

### Configuración implementada: navegación y claridad

Cinco secciones con descripción, buscador local y URL persistente: Perfil, Privacidad, Apariencia, Seguridad y acceso, Acuerdos. Búsqueda por título/opciones, vacío y limpieza, sin datos de cuenta en el índice. Guardado explícito en perfil y automático con confirmación/error en visibilidad del nombre. Preferencias sujetas al almacenamiento funcional existente. Seguridad conserva limpieza de secretos al desmontarse. Historial legal con reintento y comprobante expandible. Adaptación a dos columnas en escritorio y navegación compacta en móvil.

### Galería y actividad incorporadas

Varias fotos usan carrusel de una imagen visible, fondo decorativo difuminado, teclado, gesto y acceso al visor en el índice seleccionado. El avatar superior abre un menú de cuenta. La campana abre el centro de actividad con contador, Todo/Sin leer, lectura individual/conjunta y acceso a la preferencia en Configuración → Notificaciones. Avisos generados por actividad posterior a la incorporación de la función; sin backfill ficticio.


### Notificaciones en tiempo real y desplazamiento (2026-12-15)

La campana y el panel abierto reciben actividad por SSE sin recargar ni sondeo30s, con estado de conexión y recuperación del historial al volver. El panel conserva filtros y controles mientras se desplaza una sola lista. Los selectores compartidos, incluido idiomas, mantienen altura al subir/bajar y admiten rueda, barra, toque y teclado.
