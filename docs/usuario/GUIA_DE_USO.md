# Guía de uso de BuzzUp

Actualizada: 12 de diciembre de 2026. Describe la versión local implementada, no todas las funciones del plan de producción. También hay ayuda rápida en español e inglés dentro de la web, en `/ayuda`.

## Entrar por primera vez

En el entorno local el navegador se abre cuando el sistema está preparado. Si no aparece o la página no carga, pide al responsable del entorno revisar el arranque; abrir repetidamente otra pestaña no inicia el sistema. Si acabas de recibir una corrección de desarrollo y todavía ves el aviso anterior, recarga la página del navegador.

1. Abre BuzzUp y selecciona **Unirme a BuzzUp**. En móvil, abre **Entrar** y después **Crear cuenta**.
2. Introduce nombres y apellidos reales, un usuario único, correo, contraseña y fecha de nacimiento. Debes declarar que eres mayor de 18 años y aceptar las normas.
3. Usa entre 3 y 24 caracteres para el usuario: letras, números, puntos o guiones bajos; empieza y termina con letra o número. La contraseña admite entre 15 y 128 caracteres.
4. Confirma tu correo antes de entrar. Con SMTP configurado, BuzzUp envía un enlace: revisa también spam y ábrelo en el mismo equipo si apunta a localhost. Caduca a las 24 horas. Si el entorno usa el modo Local de pruebas, el responsable facilita el enlace de la bandeja de desarrollo.
5. Pulsa **Entrar** e introduce el correo y la contraseña.

Si no recibes el correo, abre **Entrar → Reenviar confirmación**. Introduce tu dirección; puedes solicitar otro enlace pasado un minuto. Por privacidad, la respuesta no revela si existe una cuenta. Si ya está confirmada, entra con tu contraseña. Si el usuario está ocupado, elige otro; si el correo ya se usó, intenta entrar o reenviar en vez de crear otra cuenta.

Si ya confirmaste el correo, Reenviar confirmación no genera otro mensaje. La pantalla ofrece Entrar y ¿Olvidaste tu contraseña?; para recuperar acceso a una cuenta confirmada usa esta última opción.

Si continúa sin llegar, el responsable debe revisar la cola y la configuración SMTP. En Brevo, el error 525 requiere autorizar la IP de salida del servidor que envía el correo; no las IP de quienes visitan BuzzUp. Que el registro se acepte no garantiza que el proveedor haya entregado el mensaje. Un error de correo no elimina la cuenta creada.

BuzzUp no crea perfiles ni publicaciones ficticias al iniciar. Crea tu propia cuenta para participar; si todavía no hay publicaciones de otros usuarios, el feed puede estar vacío. Las cuentas y el contenido antiguos usados para comprobar el desarrollo se retiraron de la base local.

## Confirmar y recuperar el acceso

El correo muestra la marca BuzzUp y un botón para confirmar. También incluye un enlace de texto por si el lector no muestra imágenes o botones. En la pantalla, escribe la contraseña con la que te registraste y pulsa **Confirmar mi cuenta**. Si no la recuerdas o no la elegiste tú, crea una nueva ahí mismo. Después elige **Entrar a BuzzUp**: confirmar no inicia sesión automáticamente.

Un enlace incompleto o caducado ofrece solicitar otro desde el acceso. Un fallo de conexión permite reintentar la confirmación sin afirmar que el enlace está caducado.

Si aparece un error de inicio de sesión, revisa el correo y usa el botón del ojo para comprobar la contraseña. No se eliminan espacios ni se modifica una contraseña automáticamente. Si Bloq Mayús está activo se muestra un aviso.

Si no recuerdas la contraseña:

1. Pulsa **¿Olvidaste tu contraseña?** en Entrar, o abre `/recover-password`.
2. Introduce el correo de tu cuenta. La respuesta es genérica por privacidad; solo se envía recuperación a cuentas ya confirmadas. Para una cuenta pendiente, usa Reenviar confirmación.
3. Abre el correo **Recupera el acceso a BuzzUp** y pulsa **Elegir nueva contraseña**. El enlace dura una hora y se usa una vez.
4. Escribe y repite entre 15 y 128 caracteres. Guarda la nueva contraseña y vuelve a entrar. La anterior deja de funcionar y las sesiones anteriores se invalidan.

Después de varios intentos incorrectos el acceso puede bloquearse temporalmente; espera o usa recuperación. Esta función no cambia nombres, correo ni username.

## Orientarte en el feed

| Control | Resultado |
| --- | --- |
| Para ti | Publicaciones públicas, de las más recientes a las anteriores. No hay algoritmo personalizado todavía. |
| Siguiendo | Publicaciones de las personas que sigues. Requiere entrar. |
| Guardados | Publicaciones que guardaste y que todavía puedes ver. Requiere entrar. |
| Búsqueda | Busca publicaciones y perfiles por username. Pulsa un resultado para abrir su perfil; los datos personales ocultos permanecen privados. |
| Categorías | Selecciona una categoría del ranking o del directorio. Todo quita el filtro. Los nombres los eligen los autores, no hay un catálogo fijo. |
| Actualizar publicaciones | Vuelve a consultar las publicaciones. |
| Ver más publicaciones | Carga la siguiente página cuando existe. |

La navegación lateral se compacta en pantallas intermedias. En móvil, las acciones principales aparecen en la barra inferior. Los paneles laterales se ocultan cuando no hay espacio para una lectura cómoda.

Cambiar entre Para ti, Siguiendo y Guardados limpia la búsqueda y el tema anterior, tanto en escritorio como en móvil. Quitar una publicación de Guardados la retira de esa lista; si falla la escritura, vuelve a aparecer.

## Elegir una vista

Encima del feed hay dos botones: **Vista cómoda** da más altura a las ilustraciones; **Vista compacta** reduce esa altura y el espacio de las publicaciones. La elección permanece al recargar en el mismo navegador. No cambia el contenido ni sus permisos.

El icono de luna/sol cambia el tema y el selector superior permite elegir entre ocho idiomas. Estas preferencias se recuerdan entre visitas si autorizas almacenamiento funcional. El idioma de una publicación depende de quien la escribió.

## Publicar

1. Entra y pulsa **Crear publicación**, el editor del feed o **Publicar** en la barra móvil.
2. Escribe entre 1 y 10 000 caracteres. El texto, el tema y la audiencia se conservan como borrador local para tu cuenta mientras lo editas, si el navegador permite almacenamiento.
3. Elige un tema y la audiencia: **Público** o **Seguidores**.
4. Pulsa **Publicar** y espera la confirmación. Si es pública, se vuelve a Para ti sin filtros. Si es para seguidores, se abre directamente su conversación para que puedas verla y copiar su enlace.

Una publicación para seguidores no aparece en el feed público. Su autor puede verla mediante su enlace mientras esté disponible. El borrador se guarda solo en este navegador: no se sincroniza entre dispositivos ni debe considerarse una copia de seguridad.

Puedes adjuntar hasta cuatro imágenes JPEG/PNG/WebP (8 MB cada una) o un vídeo MP4/WebM (50 MB, hasta 3 minutos). Un vídeo de hasta 90 segundos puede publicarse como Reel. Elige si permites descargar los archivos; al desactivar esta opción se bloquea la descarga ofrecida por BuzzUp, pero no las capturas o copias realizadas fuera de ese control. No se añaden publicaciones de ejemplo automáticamente.

## Interactuar

- **Me gusta**: activa o desactiva el like. El contador responde inmediatamente.
- **Guardar**: guarda una publicación para volver a ella; vuelve a pulsar para quitarla.
- **Responder**: abre el diálogo de conversación. Si no has entrado, pulsa **Entrar para responder**; el acceso sustituye la ventana actual y al terminar o cancelar vuelves a la conversación. Con sesión iniciada puedes escribir hasta 3 000 caracteres; el borrador de respuesta se conserva al cerrar y reabrir durante esa sesión de la página, y se conserva entre visitas solo si autorizaste almacenamiento funcional.
- **Copiar enlace**: copia una dirección que puedes abrir en otra pestaña. La persona que la reciba necesita los permisos correspondientes. Si el navegador no deja copiar, se abre la conversación.
- **Seguir**: sigue al autor para encontrar sus publicaciones en Siguiendo. El mismo control pasa a **Siguiendo** y permite dejar de seguirlo.
- **Más opciones → Retirar publicación**: disponible en tus publicaciones; requiere confirmar y deja la publicación fuera de circulación. No hay restauración en la interfaz actual.

Likes y guardados son optimistas: se ven al pulsar, el botón evita duplicados mientras se confirma y, si falla la operación, vuelve al estado anterior con un mensaje. Un guardado no conserva acceso a una publicación retirada o que deje de estar disponible.

Al cerrar una conversación mediante la X, Escape o Atrás, vuelves al feed conservando su posición. Los textos largos tienen **Leer más / Leer menos**.

## Datos personales

Abre **Mi perfil** para ver tu foto, portada, estadísticas y pestañas Todo, Fotos, Vídeos y Republicaciones. Pulsa los recuentos para ver seguidores o seguidos. **Editar perfil** permite cambiar tus datos, foto y portada; **Configuración** reúne ajustes y cuenta. La biografía admite hasta 280 caracteres.

La opción **Mostrar mi nombre real en el perfil y las publicaciones** está desactivada por defecto. Si la activas, esos nombres serán públicos; si la desactivas, vuelve a mostrarse tu username. Correo y fecha de nacimiento no se publican. En esta entrega no se editan el username ni el correo desde el perfil.

### Editar tus fotos y datos

El editor tiene dos pestañas: **Presentación** y **Datos personales**. Los datos adicionales son opcionales; el registro sigue pidiendo nombres y apellidos reales, username único, correo, fecha de nacimiento, contraseña y los cuatro acuerdos. El correo es obligatorio y debe confirmarse. No se solicita cédula, dirección, datos financieros ni biométricos.

1. Pulsa la cámara del avatar o **Cambiar portada** y elige JPEG, PNG, WebP o GIF de hasta 8 MB.
2. Arrastra la imagen y ajusta el zoom. El avatar muestra una máscara circular y se guarda en 512 × 512; la portada usa 3:1 y se guarda en 1500 × 500. También puedes mover el recorte con las flechas cuando tiene el foco.
3. Aplica el recorte. En un GIF se conserva la animación; se admiten hasta 15 segundos. La imagen queda preparada en el editor: aún debes pulsar **Guardar cambios**.
4. Cada nueva foto de perfil o portada guardada genera siempre una publicación pública con el cambio. Cambiar ambas genera dos publicaciones. No se repiten si guardas sin cambiarlas. Reemplazar o quitar una foto no retira las publicaciones anteriores: usa **Más opciones → Retirar publicación** para retirarlas también.

Puedes añadir biografía, género, pronombres, país, ciudad, sitio web, hasta diez intereses, idioma preferido y teléfono secundario. Los campos que se pueden publicar tienen su propio control de visibilidad, desactivado inicialmente. Biografía, avatar y portada son públicos. Correo, fecha de nacimiento y teléfono secundario permanecen privados. El teléfono secundario se almacena como dato de contacto; todavía no se verifica ni sirve para recuperar acceso por SMS.

En **Datos personales** puedes autorizar o retirar las comunicaciones comerciales independientemente de los acuerdos necesarios. La preferencia y su fecha se registran; no se han activado campañas comerciales. El idioma preferido se aplica al guardar; su persistencia en el navegador depende de tus preferencias de almacenamiento funcional. Si tu perfil cambió en otra ventana, vuelve a abrir el editor antes de guardar.

### Proteger tu cuenta

Abre **Configuración → Cuenta → Seguridad y acceso**. Las operaciones sensibles solicitan tu contraseña actual y, si tienes 2FA, un código válido del autenticador o de recuperación.

- **Autenticador:** pulsa **Configurar autenticador**, escanea el QR con tu aplicación o introduce la clave manual y escribe el código de seis dígitos para activar 2FA. El QR se genera dentro de BuzzUp. Guarda los diez códigos de recuperación antes de cerrar la pantalla: no podrás volver a consultar esa lista.
- **Entrar con 2FA:** después de tu contraseña se pide el código del autenticador. Si perdiste la aplicación, elige **Usar un código de recuperación**. Cada código funciona una sola vez. Puedes generar una lista nueva desde Cuenta; invalida todos los anteriores.
- **Passkeys:** escribe un nombre y pulsa **Crear passkey**; confirma el diálogo de tu dispositivo. Después puedes usar la opción de passkey en Entrar. Es una alternativa a la contraseña con verificación local del dispositivo; el acceso con contraseña sigue pidiendo TOTP cuando está activo. BuzzUp conserva la clave pública y no recibe tu PIN ni datos biométricos. Puedes retirar cada passkey desde Cuenta. Mantén una forma alternativa de acceso.
- Las passkeys necesitan un navegador compatible y un contexto seguro (HTTPS o localhost). Pertenecen al dominio donde se crearon; una credencial creada en localhost no se traslada automáticamente al futuro dominio público.
- **Desactivar 2FA** elimina el autenticador y sus códigos de recuperación. Los cambios de autenticador o códigos invalidan otras sesiones. Recuperar la contraseña por correo no desactiva 2FA ni elimina passkeys.

Registrar información real no equivale a comprobar identidad o edad. No hay insignias comprables, verificación documental ni verificación de edad operativa en esta versión.

Para salir, abre Configuración → Cuenta y pulsa **Cerrar sesión**. Evita usar un navegador compartido para redactar información privada: si tienes borradores guardados, al cerrar sesión puedes elegir entre conservarlos o eliminarlos.

Si falla el cierre de sesión, el perfil muestra el error y permite reintentar; no confirma una salida que el servidor no ha realizado. Si falla la carga de respuestas, la conversación muestra **Reintentar** en lugar de afirmar que todavía no hay respuestas.

## Accesibilidad y ayuda

Usa Tab y Shift+Tab para recorrer controles, Enter/Espacio para activarlos y Escape para cerrar diálogos. Al inicio hay un enlace **Saltar al contenido**. Los diálogos mantienen el foco dentro y lo devuelven al cerrar.

Si activas reducir movimiento en tu sistema, BuzzUp elimina desplazamientos y transiciones. La interfaz mantiene el estado visible mediante texto, iconos y color.

Si no cargan las publicaciones, pulsa Reintentar. Si una interacción muestra un error, revisa su estado antes de intentarla otra vez. Si una publicación no está disponible, su enlace puede haber perdido acceso o su autor puede haberla retirado.

## Qué está pendiente

Comunidades/clubs, suscripciones, mensajes privados y controles reales de identidad/edad todavía no están disponibles. El contenido explícito/restringido permanece deshabilitado. Consulta las normas desde el enlace de la aplicación; no interpretes el plan futuro como una función activa.

La base local conserva publicaciones e interacciones al reiniciar la web. Esta edición no está desplegada para uso público.


## Carga de listas y paginación

Al abrir un perfil, sus comentarios o Reels, la lista comienza automáticamente en la primera página. **Cargar más** aparece cuando hay otra página disponible. Si una lista falla después de actualizar la aplicación, vuelve a abrir esa sección y pulsa **Reintentar** si el problema continúa.


## Ver y comentar archivos

En escritorio, abre una publicación multimedia para ver el archivo a la izquierda y la conversación a la derecha. La lista de comentarios se desplaza de forma independiente y el editor permanece debajo. En móvil se distribuyen verticalmente. El menú principal sigue disponible en perfiles, ajustes, ayuda y Reels; cierra el visor para volver a usar la navegación de fondo.

En el editor de comentarios, **Adjuntar imágenes o vídeo** permite elegir hasta cuatro imágenes o un vídeo. **GIF** abre un buscador de GIPHY: escribe una palabra, elige un resultado y publícalo con o sin texto. No abre el selector de archivos del dispositivo. La búsqueda y reproducción se cargan desde el proveedor externo. Puedes comentar solo con el archivo, añadir texto o responder a otra persona. Elige si permites descargar los archivos que tú adjuntas. Los GIF de catálogo muestran su atribución GIPHY; al eliminar un comentario deja de mostrarse su GIF en BuzzUp. El catálogo externo conserva sus propios archivos públicos.

Los borradores pertenecen a tu cuenta, publicación y respuesta. Permanecen durante esta sesión de la página; solo se escriben en almacenamiento persistente del navegador si autorizaste la categoría funcional. No sustituyen una copia de seguridad.

## Reels y reproducción

Reels muestra un vídeo activo en un marco vertical 9:16. Puedes avanzar y retroceder con los botones, las teclas ↑/↓ o la rueda del ratón sobre el vídeo; en escritorio los comentarios se mantienen a la derecha. En móvil aparecen debajo, conservando el menú inferior. Un vídeo horizontal se adapta al marco sin deformarse. El vídeo se pausa o reanuda al tocarlo. Los controles flotantes de BuzzUp muestran reproducción en el centro y sonido/pantalla completa en una esquina, con una línea fina de progreso en el borde inferior. Al reproducir, los controles secundarios se ocultan tras 1,8 segundos sin actividad; mueve el puntero o usa Tab para recuperarlos. El sonido y el progreso siguen accesibles. Mientras están pausados, enfocados con teclado o arrastrando la barra, los controles permanecen visibles. Permiten pausar, retroceder o adelantar **10 segundos**, buscar un momento con la barra de progreso, activar sonido y solicitar pantalla completa si el navegador la admite. Las teclas ↑/↓ no cambian de reel mientras escribes o usas un selector/menú. La rueda sobre los comentarios desplaza esa conversación, sin cambiar de publicación.

Los GIF no muestran barra de reproducción, sonido, saltos ni pantalla completa: solo un pequeño botón para pausar o reanudar su animación. Los vídeos adjuntos a comentarios usan los controles propios y no se reproducen automáticamente como el reel principal.

Al activar o silenciar el sonido, tu elección se mantiene en los siguientes vídeos y al cambiar de sección durante esta visita. Si permitiste cookies funcionales, también se recuerda al recargar, mediante `buzzup-sound`, hasta 180 días. Si no, al recargar comienza en silencio. Si el navegador bloquea la reproducción con audio, pulsa **Reproducir con sonido**: la aplicación conserva tu elección. Al enfocar el reproductor puedes usar Espacio/K para reproducir, ←/→ para saltar 10 segundos, M para sonido y F para pantalla completa.

Los vídeos se pausan al salir de pantalla o cambiar de pestaña. Si tu sistema reduce movimiento, Reels y GIF no se reproducen solos: usa Reproducir. El botón de tres puntos contiene opciones del archivo, incluida **Descargar archivo** cuando el autor lo permite. Guardar una publicación y descargar un archivo son acciones distintas.

## Si un archivo no sube

Comprueba formato y tamaño. La aplicación diferencia archivo no admitido, tamaño o resolución excesivos, preparación agotada, servicio no disponible y acuerdos pendientes. Si se solicitan acuerdos al cambiar foto/portada, revísalos en esa pantalla y continúa. El texto del borrador se conserva al fallar una carga. No reenvíes la publicación hasta que termine de prepararse el archivo.


Si un vídeo ya se está reproduciendo y abres sus comentarios, el vídeo de fondo se pausa y el visor continúa desde ese momento. Al cerrar el visor, el vídeo del feed permanece pausado y conserva la posición alcanzada. Esto evita audio duplicado.

## Categorías, hashtags y GIF populares

**Sigue tu curiosidad** muestra hasta diez categorías con actividad pública durante las últimas 24 horas. El orden prioriza autores distintos y después publicaciones; puede haber menos de diez si no hay más actividad. No se inventan tendencias ni se cuentan muestras, publicaciones privadas o retiradas. **Ver todas las categorías** permite buscar y cargar más categorías con publicaciones públicas disponibles, incluidas las más antiguas. En móvil abre **Explorar categorías y tendencias**.

Al crear una publicación puedes buscar y seleccionar una categoría existente o escribir una nueva, entre 2 y 40 caracteres. Se crea al publicar, no al escribir el borrador. Mayúsculas y espacios se normalizan: «Espacio Profundo» se guarda como `espacio-profundo`. Las categorías de publicaciones privadas no se anuncian en el directorio público.

Escribe `#` y una palabra para añadir hashtags; las sugerencias usan actividad pública de BuzzUp. Usa ↑/↓ y Enter o pulsa una sugerencia. Escape cierra solo esa lista. También puedes pulsar un hashtag en tendencia. Se permiten hasta veinte distintos, de hasta cincuenta caracteres; admiten letras de otros alfabetos. Pulsa un hashtag publicado para buscar esa etiqueta exacta: `#arte` no incluye `#artista`.

**GIF populares en BuzzUp** ofrece GIF de GIPHY ya utilizados en publicaciones o comentarios públicos durante las últimas 24 horas. Los contadores reflejan usos dentro de BuzzUp y el orden prioriza autores distintos. Selecciona **Usar GIF** y publica; puedes acompañarlo de texto. Un GIF de catálogo no se combina con archivos o un Reel en la misma publicación. El botón **Buscar GIF** pide una palabra y busca en GIPHY; no carga tendencias externas automáticamente. Los archivos de las vistas previas siguen procediendo de GIPHY. No se ofrece reutilización de fotos de otras personas en este incremento.

## Perfiles, comentarios e idiomas

Pulsa el nombre o avatar en una publicación/comentario, una sugerencia o un resultado de búsqueda para abrir el perfil público. La búsqueda de personas usa usernames y no busca en nombres reales ocultos, correos o teléfonos.

Cada comentario distingue **Me gusta**, **Responder** y **Compartir**. Responder indica a quién contestas y enfoca el editor. Compartir copia un enlace al comentario; quien lo recibe necesita acceso a la publicación. El enlace encuentra y resalta el comentario incluso si está después de la primera página. **Más opciones** reúne Editar/Eliminar según los permisos existentes. Las respuestas conservan sus líneas de hilo y controles para plegarlas.

En Reels, la rueda funciona sobre el vídeo y las áreas vacías de la página, aunque hayas hecho clic fuera del vídeo. Sobre los comentarios desplaza su panel, sin cambiar de Reel. Los campos de texto, menús, diálogos y pantalla completa conservan su propia interacción. Las flechas ↑/↓ siguen disponibles fuera de los campos.

El selector superior permite español, inglés, portugués, francés, alemán, ruso, chino simplificado y japonés. También puedes elegir idioma en Configuración y en el perfil. La elección se conserva en los enlaces internos y en la dirección mediante `?lang=`, incluso al recargar sin cookies opcionales. Para recordarla al abrir una dirección sin ese parámetro, autoriza almacenamiento funcional. Las publicaciones, categorías e intereses de usuarios no se traducen automáticamente. Los 18 documentos legales y los correos de confirmación, reenvío y recuperación aparecen en el idioma elegido al realizar la acción. Los enlaces de correo conservan ese idioma. Las traducciones nuevas son iniciales y requieren revisión lingüística antes del lanzamiento público.

## Publicar con más espacio y elegir opciones

Crear publicación abre un editor más amplio en escritorio y una hoja adaptada al móvil. Desplaza el contenido para revisar adjuntos, categoría y audiencia; el botón Publicar permanece visible. Cerrar y volver a abrir conserva el borrador de la sesión. Los desplegables usan el mismo diseño claro/oscuro: Tab enfoca, las flechas recorren opciones, Enter selecciona y Escape cierra la lista sin cerrar el editor. En categoría puedes seleccionar una existente o escribir una nueva; se crea al publicar.

La versión legal `2026-12-12.2-draft` puede solicitar revisar nuevamente los acuerdos. Los documentos siguen siendo borradores y contienen datos operativos pendientes.

## Acuerdos guardados, GIF y compartir

Si tus acuerdos están pendientes al editar el perfil, marca los cuatro y pulsa **Guardar cambios**: se guardan primero los acuerdos y después los datos del perfil. Tras guardarlos verás «Acuerdos legales guardados». En **Configuración → Acuerdos** puedes consultar las cuatro aceptaciones, versión, fecha e idioma; esta sección se conserva al recargar. El aviso previo a publicar mantiene su botón **Guardar mis acuerdos**. Si una petición falla, se conservan las casillas marcadas y puedes reintentar. Los consentimientos comerciales siguen siendo independientes y opcionales.

La descripción de una publicación aparece antes de sus archivos. Los GIF publicados usan la versión original disponible de GIPHY y su proporción natural; se reducen si no caben en pantalla. Las vistas previas permanecen compactas. No tienen una barra de controles de vídeo.

En **Compartir** de una publicación pública encontrarás **Republicar en mi perfil**; después aparece en **Mi perfil → Republicaciones** y puedes deshacerla. Una publicación solo para seguidores conserva sus permisos y no ofrece republicación pública. En la cabecera de tu perfil también tienes **Compartir** para copiar su enlace o utilizar el menú de compartir del dispositivo.

## Abrir archivos en grande

Pulsa una imagen o un GIF de una publicación para abrir el visor. Se muestra exactamente el archivo elegido. En escritorio los comentarios están a la derecha; en móvil, debajo del archivo. Si hay varios archivos, usa las flechas laterales o las miniaturas inferiores. Con el foco en el visor también puedes usar ←/→; en móvil puedes deslizar horizontalmente sobre la imagen. El borrador del comentario se conserva mientras recorres la publicación.

El GIF conserva un botón de pausa independiente en su esquina. Cierra el visor con la X o Escape para volver al archivo original. Iniciar sesión para responder reemplaza temporalmente el visor y, al regresar, conserva el archivo seleccionado.

Las imágenes y los GIF de los comentarios también se amplían en el mismo visor. Usa **Volver a la publicación** para recuperar los archivos originales; no se abre una segunda ventana.

## Buscar y elegir GIF

Pulsa **Buscar GIF** en la publicación o el botón **GIF** al comentar. Escribe una palabra o usa las sugerencias de reacciones. El panel permite desplazarse con rueda del ratón o gesto vertical del teléfono; la búsqueda permanece visible. **Ver más** añade resultados conservando los anteriores. Si falla una carga, puedes **Reintentar** sin perderlos.

Pasa el cursor o enfoca un resultado con el teclado para ver su animación silenciosa. Con movimiento reducido se muestran imágenes estáticas. Pulsa el GIF elegido para adjuntarlo al borrador. La X, Escape o un clic fuera del selector vuelven al editor/comentario sin cerrarlo ni borrar el texto. **GIF populares en BuzzUp** mantiene las tendencias de uso de la plataforma como opción independiente.

En **GIF populares en BuzzUp** solo aparecen miniaturas seleccionables, sin botones de reproducción ni «Usar GIF». Haz clic en una miniatura o enfócala y pulsa Enter para adjuntarla. Puedes previsualizar la animación pasando el cursor o con el foco; se respeta la preferencia de movimiento reducido.

## Editar algo que ya publicaste

1. Abre los **tres puntos** de una publicación tuya y elige **Editar publicación**. También funciona desde tu perfil y desde el visor con comentarios.
2. Cambia el texto, sus hashtags o la categoría. Puedes añadir o quitar imágenes/vídeo, sustituir un GIF y ajustar la visibilidad y las descargas. Para reemplazar un GIF por archivos, pulsa primero **Quitar GIF**.
3. Pulsa **Guardar cambios**. Se conservan los me gusta, comentarios, guardados y republicaciones; aparece **editado** junto a la fecha original.

Si intentas cerrar con cambios, BuzzUp te pregunta si quieres descartarlos. **Cancelar** te devuelve al editor. Si falla el guardado, tu texto y selección siguen en el editor para reintentar. El borrador de edición no se recupera después de recargar o cerrar la pestaña.

Si otra ventana modificó la publicación, verás un aviso y podrás **Cargar versión actual**. Confirma solo si quieres descartar el borrador local y empezar con esa versión. No se sobrescriben cambios ajenos silenciosamente.

Cambiar la visibilidad a **Seguidores** restringe el acceso desde BuzzUp; no elimina copias externas que alguien haya guardado antes. Retirar un archivo de esta publicación no elimina una foto de perfil/portada que siga usándose allí. Editar la publicación de un cambio de avatar/portada no cambia el perfil actual.

## Título opcional, fotos y respuestas

Al crear o editar una publicación puedes escribir un **Título (opcional)** de hasta 200 caracteres. Aparece en negrita encima de la descripción y de las fotos. Déjalo vacío si no lo necesitas. No es el texto alternativo de la imagen.

Después de seleccionar una foto, la vista previa muestra la imagen completa. Pulsa **Editar foto** para elegir su proporción, arrastrarla o moverla con flechas, acercar, girar y ajustar brillo/contraste. **Restablecer** vuelve al origen disponible en ese editor. **Aplicar cambios** prepara el archivo para el borrador; todavía debes publicar o guardar la publicación. **Cancelar** mantiene la foto anterior. Si falla la preparación, puedes reintentar sin perder el encuadre. GIF y vídeos conservan sus controles propios.

En los comentarios, **Me gusta**, **Responder** y **Compartir** son acciones distintas. Las respuestas muestran a quién contestan; al responder verás su nombre y un fragmento encima del editor. Puedes ocultar/mostrar respuestas sin perder una edición abierta. Los tres puntos reúnen editar o eliminar según tus permisos. Eliminar pide confirmación y conserva las respuestas del hilo. Compartir permite copiar un enlace al comentario; Escape cierra ese menú sin cerrar el visor.

## Retirar una publicación

En los tres puntos de una publicación tuya, pulsa **Retirar publicación**. BuzzUp abre su propia confirmación: **Cancelar** conserva la publicación; **Retirar publicación** ejecuta la retirada. También puedes cancelar con Escape o cerrando el diálogo antes de confirmar.

Mientras se procesa, los botones quedan bloqueados. Si la petición falla, la publicación permanece visible y puedes reintentar desde el mismo diálogo. Al completarse desaparece de la lista; si la abriste en el visor, este se cierra. La retirada no usa ventanas de confirmación del navegador.

## Perfil y búsqueda de conexiones

La cabecera reúne portada, avatar, nombre público, biografía y los datos que la persona haya decidido compartir. Los intereses aparecen separados de los enlaces y la ubicación. **Compartir** copia o comparte el enlace del perfil; **Editar perfil** aparece en tu cuenta, y **Seguir / Siguiendo** en otras cuentas. Las pestañas **Todo, Fotos, Vídeos y Republicaciones** filtran el contenido conservando sus permisos.

Pulsa el contador de **seguidores** o **seguidos** para abrir la lista. Escribe un username (con o sin @) o un nombre público en la barra superior; busca en toda esa lista, aunque aún no hayas pulsado **Cargar más**. Limpiar búsqueda recupera la lista completa desde su primera página. Un nombre real oculto no se utiliza para encontrar personas. Si no hay coincidencias, prueba otro nombre; si falla la conexión, pulsa **Reintentar**. La lista se desplaza sin ocultar el buscador. Abre cualquier persona para visitar su perfil.

## Encontrar y cambiar tu configuración

Configuración organiza las opciones en **Perfil**, **Privacidad**, **Apariencia**, **Seguridad y acceso**, **Notificaciones** y **Acuerdos**. **Buscar en configuración** filtra los títulos y las descripciones: escribe, por ejemplo, «contraseña», «idioma» o «cookies». No busca personas ni el contenido privado de la cuenta. Puedes limpiar la búsqueda para recuperar todas las secciones. Cada sección tiene su propia dirección y funciona con Atrás/Adelante del navegador.

En Perfil, usa **Guardar cambios** antes de cambiar de sección. En Privacidad, la visibilidad del nombre se guarda automáticamente: verás si está guardando, si terminó o si ocurrió un error. Si falla, se conserva el valor anterior; vuelve a cambiar el interruptor para reintentar. Apariencia permite previsualizar tema claro/oscuro, elegir idioma y vista del feed. Las cookies funcionales permiten recordar esas preferencias; la vista del feed se guarda para próximas cargas cuando están permitidas.

Seguridad y acceso reúne contraseña, autenticador, recuperación, passkeys y cierre de sesión. Las contraseñas introducidas en esa sección se descartan al salir. **Cerrar otras sesiones** desconecta los demás dispositivos. **Eliminar mi cuenta** pide tu contraseña y la oculta de inmediato; si entras antes de 14 días puedes conservarla. En Acuerdos puedes consultar documentos aceptados, fechas e idioma; **Detalles del comprobante** permite ver la referencia completa. Si no se carga el historial, pulsa Reintentar.

Las fotos, vídeos y GIF individuales del feed ajustan su marco a la proporción del archivo, con un máximo de altura adecuado a la pantalla. Las galerías con varias fotos muestran un archivo completo por vez en un carrusel con fondo difuminado. Abre un archivo para verlo en grande y recorrer los demás; los reels conservan su visor vertical.

## Galerías, menú de cuenta y notificaciones

Con varias fotos, la publicación muestra una foto por vez y el espacio sobrante se rellena con un difuminado de esa misma imagen. Cambia con las flechas, los puntos inferiores, ←/→ al enfocar la galería o un gesto horizontal en el móvil. La imagen se muestra completa; el difuminado es decorativo. Pulsa la foto para abrir el visor directamente en ese archivo y ver sus comentarios. No hay reproducción automática del carrusel.

Pulsa tu foto de la barra superior para abrir **Mi perfil**, **Configuración**, **Guardados** o **Cerrar sesión**. El menú funciona con teclado: Tab/flechas, Inicio/Fin y Escape para cerrarlo y volver al botón. Si cerrar sesión falla, puedes reintentarlo desde el mismo menú.

La **campana** muestra avisos por likes en tus publicaciones/comentarios, nuevos comentarios, respuestas a tus comentarios, republicaciones y nuevos seguidores. El contador corresponde a avisos sin leer que todavía puedes consultar. Abre **Todo** o **Sin leer**, marca uno como leído con el botón de verificación o utiliza **Marcar todas como leídas**. Al abrir un aviso sin leer, primero se confirma su lectura y después se abre el perfil o la conversación. La lectura se conserva al recargar. Una acción fallida conserva el aviso y permite reintentar.

En **Configuración → Notificaciones** puedes desactivar nuevos avisos dentro de BuzzUp; el historial anterior sigue disponible. Estas notificaciones se generan a partir de la incorporación de esta función, sin reconstruir actividad anterior. No se generan avisos por tus propias interacciones ni por guardar publicaciones. Deshacer una interacción o perder acceso al contenido hace que el aviso deje de aparecer. Repetir un like/seguimiento no crea avisos duplicados para la misma persona y recurso.

La campana y la lista abierta se actualizan en tiempo real: no tienes que recargar ni esperar un ciclo de 30 segundos. El panel indica **En tiempo real**, **Conectando**, **Reconectando** o **Sin conexión**. Si se corta la conexión, los avisos siguen guardados y se recuperan al reconectar; también puedes usar **Reintentar**. Marcar como leído se refleja en las otras pestañas de esa cuenta. No son avisos push del sistema operativo y necesitas tener BuzzUp abierto.

El encabezado y los filtros permanecen visibles mientras desplazas la lista, con una sola barra de desplazamiento. La marca de lectura conserva su espacio para que el texto no salte. Los botones de lectura se bloquean mientras se confirma la acción; si falla, el mensaje permite reintentar.

En el selector de idiomas, usa la rueda del ratón, el gesto táctil o la barra de desplazamiento. La lista conserva su tamaño al subir y bajar. Con teclado puedes usar las flechas, Inicio/Fin, Enter y Escape.


## Acceso a la instalación alojada

La página abre directamente BuzzUp y utiliza su registro e inicio de sesión habituales, sin una contraseña compartida del navegador. Las cuentas y publicaciones locales solo aparecen en el servidor después de migrar la base con sus datos y los archivos asociados. Usa los datos sintéticos indicados por quien administra la evaluación; no introduzcas información personal real en el entorno gratuito. Si la evaluación usa bandeja de correo local, no recibirás mensajes por Internet: la administración debe facilitar el enlace privado de confirmación. El envío por correo requiere que se configure SMTP en el servidor.

### Servicios de la versión alojada

El buscador de GIF necesita que el administrador active GIPHY en el servidor. Si aparece «GIF no disponible mientras se configura el servicio», la configuración del servicio está pendiente; cambiar tu contraseña o crear otra cuenta no lo resuelve. Tras una actualización del administrador, recarga la página y vuelve a abrir el buscador.

Para correos, una solicitud aceptada no confirma entrega. Después de activar Brevo puedes solicitar otra vez el correo correspondiente. Si tu cuenta ya está confirmada y necesitas entrar, utiliza Recuperar contraseña. Los correos conservan el idioma seleccionado.

### Actualizaciones de la plataforma

Durante una actualización puede aparecer brevemente una página de mantenimiento. Espera y vuelve a cargar la página; no necesitas crear otra cuenta. El administrador conserva los archivos de los usuarios y las claves de sesión del servidor al publicar nuevas versiones.

Si el mantenimiento continúa después de una actualización fallida, el administrador debe revisar el despliegue y retirar el archivo de mantenimiento del sitio afectado. No necesitas volver a registrarte ni cambiar tu contraseña por ese motivo.

## Denunciar y bloquear

Abre los tres puntos de una publicación, un comentario o un perfil.

- **Denunciar** pide un motivo y guarda el caso para revisión. El autor no ve quién lo envió.
- **Bloquear** oculta ambas cuentas entre sí y elimina el seguimiento. Puedes deshacerlo en **Configuración → Privacidad → Cuentas bloqueadas**.

## Límites de uso

Hay límites de publicaciones, comentarios, archivos e intentos de acceso. Al llegar a uno verás un mensaje que indica cuándo volver a intentarlo; tu borrador se conserva. Cada cuenta puede subir hasta 30 archivos al día.
