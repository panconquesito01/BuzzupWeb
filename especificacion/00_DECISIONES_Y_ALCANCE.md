# BuzzUp decisiones y alcance

Fecha de referencia: 8 de diciembre de 2026. Estado: especificación en elaboración con decisiones de producto confirmadas y parámetros técnicos propuestos.

## Cómo leer la especificación

**Confirmado** identifica instrucciones del propietario. **Propuesto** identifica una decisión de diseño concreta que se puede revisar. **Pendiente** necesita información o validación. Un parámetro propuesto permite diseñar y estimar; no demuestra aprobación del lanzamiento. Los valores se mantienen en el catálogo de límites de [funcionalidades](01_FUNCIONALIDADES.md).

Cada requisito tiene un identificador estable. Los criterios de aceptación permiten convertirlo en una prueba. Los documentos temáticos son la especificación detallada; el plan principal sirve de índice y visión. Ante una contradicción, aplicar primero las decisiones confirmadas y resolver la contradicción antes de implementar el requisito afectado.

## Decisiones confirmadas

| ID | Decisión | Consecuencia |
| --- | --- | --- |
| D01 | Nombre BuzzUp | Marca común de todas las áreas; disponibilidad de dominio/marca pendiente |
| D02 | Red social generalista | Cualquier temática admitida por las normas; arte no limita el producto |
| D03 | Ambición comparable a Facebook, Instagram, X y Reddit | Calidad de experiencia y profundidad funcional; capacidad se valida con cargas reales |
| D04 | Plataforma web con arquitectura hexagonal | Reglas de negocio independientes de frameworks/proveedores |
| D05 | Audiencia adulta | Política de acceso por edad y mecanismos efectivos por mercado |
| D06 | Contenido sensible controlado | Etiquetado, advertencia, oculto inicialmente y preferencias explícitas |
| D07 | Admitir contenido sexual explícito consensuado con acceso restringido | Política, edad/consentimiento, distribución privada y proveedores compatibles son parte del diseño |
| D08 | Visión global, español e inglés desde el inicio | Interfaz, errores, ayuda y normas disponibles en ambos idiomas |
| D09 | Moderación humana con distintas personas casi a diario | Se necesita concretar turnos, permisos, sustituciones y urgencias |
| D10 | Experiencia visual muy pulida | Diseño, interacción, accesibilidad y rendimiento son criterios de aceptación |
| D11 | Información real al registrarse y username público único de libre elección dentro de normas | Identidad personal y presentación social separadas |
| D12 | El usuario decide qué datos personales de perfil mostrar y puede editarlos | Privados por defecto; autorización y proyección por campo |
| D13 | Contenido explícito permitido también en feeds de personas habilitadas que elijan verlo | No limitarlo obligatoriamente a una zona independiente |
| D14 | Solo suscriptores pueden crear clubs/comunidades; participar puede ser gratuito | Capacidad de creación vinculada al plan, no al rol de moderador |
| D15 | Monetización mediante suscripciones para mejorar capacidades | Planes, precios e insignias concretas por definir; sin presumir pago por contenido explícito |
| D16 | Presupuesto y equipo de desarrollo todavía sin definir | Diseñar desarrollo local y adapters de prueba; no inventar capacidad o costes aprobados |
| D17 | Sin estimación de horarios ni cobertura de moderación | No prometer atención permanente; publicación restringida según capacidad efectiva |
| D18 | Brevo SMTP como proveedor provisional de correo | Confirmación y reenvío con credenciales fuera del código; validación real de acceso y remitente antes de declarar entrega operativa |
| D19 | El autor decide si permite descargar sus archivos | Control en interfaz y API, sin prometer DRM ni impedir capturas |
| D20 | Menú principal visible en las páginas de la plataforma | Navegación compartida en perfiles, ajustes y Reels, con adaptación móvil |
| D21 | Multimedia a la izquierda y comentarios a la derecha en escritorio; Reels verticales | Marco 9:16 y conversación permanente en Reels, composición apilada en móvil |
| D22 | Comentarios con imágenes, vídeo y botón GIF | Buscador de catálogo GIPHY confirmado; GIF se elige por búsqueda, no mediante un archivo del dispositivo |
| D23 | Responsable persona natural en Colombia: David Steven Rivera Alfonso; contacto público davidrivera0712@gmail.com | Borradores legales identificados; domicilio/teléfono y revisión previa a operación pública pendientes |


## Decisiones propuestas

| ID | Propuesta | Razón y validación |
| --- | --- | --- |
| P01 | Seguimiento como relación principal; perfil privado con solicitudes | Un modelo social comprensible para la primera versión |
| P02 | Inicio separado en Para ti, Siguiendo y Comunidades | Elegir entre descubrimiento, relaciones y contexto temático |
| P03 | Contenido explícito excluido de visitantes, promociones públicas y recomendaciones no consentidas | En feeds habilitados se aplica D13 y los filtros por categoría |
| P04 | Nombre público derivado del username cuando el nombre real está oculto | No filtrar nombres privados mediante menciones, avisos o búsquedas |
| P05 | Next.js + ASP.NET Core + PostgreSQL | Base técnica detallada en arquitectura; pendiente confirmación de recursos del equipo |
| P06 | Monolito modular y worker, con una región inicial | Fronteras claras y despliegue operable; expansión por medición |
| P07 | Moderación previa del material sexual explícito antes de distribución | Revisar acceso, clasificación y registros necesarios; depende de capacidad humana |
| P08 | Sin emisiones en directo ni llamadas en la primera versión | Son superficies distintas de seguridad, coste y moderación |
| P09 | Sin anuncios ni venta de datos como requisito inicial | Suscripciones según D15; no introducir seguimiento por defecto |
| P10 | Comunidades públicas y restringidas en beta; privadas por invitación después | Conservar límites de permisos verificables |

## Decisiones pendientes

| ID | Pregunta o validación | Qué depende de ella |
| --- | --- | --- |
| Q01 | Personas que desarrollan y mantienen; experiencia y dedicación | Calendario, reparto de trabajo, stack definitivo |
| Q02 | Presupuesto mensual y capacidad de crecimiento | Proveedores, medios, verificaciones, operación y cuotas |
| Q03 | Número de moderadores, horarios, idiomas y responsable urgente | Pendiente para lanzamiento; el propietario todavía no dispone de estimación |
| Q04 | Precios, periodos, límites por plan y alcance de verificación premium | Suscripción de capacidades confirmada; no asumir venta de publicaciones |
| Q05 | País de establecimiento del operador y mercados habilitables | Contratos, atención, privacidad y matriz de disponibilidad |
| Q06 | Categorías sexuales concretas y evidencias de edad/consentimiento | Casos de admisión, almacenamiento protegido y revisión |
| Q07 | Requisitos de habilitación por categoría y mercado | Feed consentido confirmado; la preferencia no sustituye la habilitación |
| Q08 | Ranking con likes o incorporación posterior de votos | Modelo de interacción y explicación del feed |
| Q09 | Reacciones adicionales al like y comportamiento de citas | Alcance de producto; no bloquea textos, imágenes y respuestas |
| Q10 | Historias, formato de vídeo corto, grupos y perfiles profesionales | Orden de expansión; no presentarlos como disponibles en beta |

## Qué significa global

La interfaz y el producto se diseñan para ambos idiomas y múltiples países. La disponibilidad se administra por mercado y categoría: `disabled`, `general_only`, `restricted_adult_enabled`. Un país no se habilita automáticamente por tener traducción. La matriz registra revisión, responsable, requisitos de edad, proveedores y fecha de próxima evaluación.

Las reglas geográficas se aplican en API y distribución, no solo en una pantalla. Los casos de localización incierta, proxy o fallo del proveedor reciben el tratamiento definido para ese mercado. La comprobación de IP es una señal, no una garantía de país ni edad.

## Capas de alcance

**Núcleo social:** cuenta, perfil, publicación, feeds, relaciones, comentarios, guardados, búsqueda, mensajes, comunidades, avisos y moderación. La creación pública de comunidades depende de suscripciones y derechos completos, según D14.

**Multimedia y acceso adulto:** procesamiento, verificación, consentimiento, clasificación, revisión previa, acceso, reclamaciones y retirada. Sus categorías se activan cuando el flujo completo está preparado.

**Expansión:** historias, experiencia dedicada de vídeo corto, grupos de chat, Studio, recomendaciones avanzadas, monetización adicional y marketplace. Las suscripciones necesarias para crear clubs pertenecen a la entrega de clubs; otras expansiones tienen su propia especificación y puerta de salida.

## Regla de terminado

Una funcionalidad está terminada cuando cubre permisos, carga/vacío/error, accesibilidad, traducción ES/EN, casos límite, almacenamiento real, observabilidad, pruebas y soporte. Un botón, mock o animación no satisface por sí mismo un caso de uso. Los pendientes críticos se cierran antes de habilitar la capacidad afectada; otros se mantienen explícitos en el backlog.

## Revisiones siguientes

Siguientes revisiones: campos reales obligatorios y opciones de visibilidad; catálogo fino de contenido/garantías; comportamiento de reacciones y clubs; prototipo navegable; precios/cuotas. Recursos, cobertura, operador e infraestructura se cerrarán cuando exista esa información. Identidad privada, feed adulto voluntario y creación de clubs por suscripción ya están confirmados y no se vuelven a preguntar sin una contradicción nueva.


D24 — El propietario eligió GIPHY para el buscador de GIF y facilitó una clave API Web. Configuración en User Secrets, búsqueda en el cliente, referencia por ID y validación del proveedor antes de publicar. El flujo de comentarios debe pausar el reproductor de fondo y evitar reproducción duplicada.


### D25 — Controles multimedia y navegación (confirmado, 2026-12-09)

GIF sin barra ni controles de vídeo; reproductor propio con saltos de ±10 segundos; cambio de Reels por rueda sobre el vídeo y flechas ↑/↓; la elección de audio se mantiene entre vídeos. Implementado con preferencia durante la visita y persistencia entre visitas solo con cookies funcionales. Menús, selectores, escritura, comentarios y pantalla completa conservan sus interacciones.

Refinamiento de D25: el propietario pide una composición social tomando TikTok e Instagram como referencias visuales. Reproducción central, utilidades flotantes, progreso mínimo y ocultación de secundarios durante reproducción; conservar operación táctil/teclado, GIF sin barra y saltos de 10 segundos.

### D26 — Perfil completo y seguridad (confirmado, 2026-12-12)

El propietario decidió publicar siempre los reemplazos guardados de avatar y portada, mantener correo obligatorio y teléfono secundario opcional, e incluir ahora TOTP, códigos de recuperación y passkeys. No esperar a una entrega posterior de seguridad.

Editor amplio con recorte circular de avatar 512 × 512 y portada 1500 × 500, GIF animado y publicación pública por cada imagen cambiada. No se duplican posts al guardar sin cambios; eliminar/reemplazar imágenes no retira publicaciones anteriores. Datos opcionales después del registro, visibilidad del servidor por campo y consentimiento comercial independiente. Nunca publicar email, DOB ni teléfono. No pedir documentos, biometría ni datos financieros en el registro.

Implementación local: passkeys son acceso primario alternativo con verificación del dispositivo; contraseña con 2FA requiere autenticador o recuperación de un uso. No hay SMS ni verificación real de identidad/edad. Detalles de implementación y límites: docs/tecnica/PERFILES_Y_SEGURIDAD.md.

### D27 — Descubrimiento e idiomas (confirmado, 2026-12-12)

El propietario pide portugués, francés, alemán, ruso, chino y japonés adicionales; categorías elegidas o creadas por el autor al publicar, con ranking24h y opción de ver todas. No se contrata clasificación IA. Para tendencias multimedia en este incremento, usar solo referencias GIPHY ya utilizadas públicamente dentro de BuzzUp; imágenes de usuarios quedan después. No confundir popularidad interna con tendencias de la API externa.

Implementación: hasta10categorías,10hashtags y20GIF públicos elegibles, priorizando autores distintos y después usos. Directorio paginado de categorías públicas con actividad; nombres normalizados evitan variantes por mayúsculas/espacios. No poblar con popularidad ficticia. Hashtags con autocompletado, perfiles navegables y búsqueda por username sin exponer identidad oculta. Comentarios con acciones diferenciadas y permalink bajo permisos. Rueda de Reels disponible fuera del vídeo salvo controles/conversación/overlays.

Los seis idiomas nuevos son catálogos iniciales pendientes de revisión lingüística. D28 amplía documentos legales y correos a los mismos ocho idiomas. Detalle: docs/tecnica/DESCUBRIMIENTO_E_IDIOMAS.md.

### D28 — Idioma integral y controles cómodos (confirmado, 2026-12-13)

Interfaz, 18 borradores legales y correos de confirmación/reenvío/recuperación deben respetar el idioma elegido. El usuario autorizó expresamente enviar solo textos públicos de borradores legales y plantillas de correo a Google Translate para obtener traducciones estáticas; no datos de cuentas ni secretos. Se conserva el idioma en enlaces y recibos. Los documentos no se consideran aprobados jurídicamente ni revisados por hablantes nativos. Desplegables coherentes en todas las pantallas y editor de publicación más amplio, responsive y con acción accesible.

### D29 — Seguridad previa a la apertura (confirmado, 2026-12-24)

El propietario autorizó aplicar todo el plan de la auditoría en local, sin desplegar. Decidió mantener el registro abierto y permitir imágenes, GIF y vídeo a todas las cuentas confirmadas.

Valores propuestos en la implementación, revisables: límites por acción, 30 archivos y 300 MB al día, sesión máxima de 30 días, 14 días para recuperar una cuenta eliminada y limpieza a los 7 o 30 días. Detalle: docs/tecnica/SEGURIDAD_Y_MODERACION.md.

Sin decidir: alojamiento y presupuesto, quién modera y en qué horario, y cuenta de Cloudflare para Turnstile.

### D30 — Migraciones al desplegar (confirmado, 2026-12-25)

El propietario pide que la base de Monster se actualice automáticamente en cada despliegue. La API aplica las migraciones pendientes antes de atender peticiones y no arranca si fallan. Sustituye al control manual con `MONSTER_SCHEMA_VERSION`. La copia de seguridad previa sigue siendo manual.
