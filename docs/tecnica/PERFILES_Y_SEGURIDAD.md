 # Perfiles y seguridad de cuenta

Implementado el 12 de diciembre de 2026; entorno local, sin habilitar despliegue público.

## Límites y responsabilidades

Domain mantiene `MemberProfile`, `ProfileDetails` y la marca `Post.ProfileChange`; no conoce EF ni ASP.NET. Application valida propiedad, acuerdos vigentes, revisión y puertos `IAccountSecurity`/`IPasskeyAccounts`. Infrastructure adapta Identity, EF y FFmpeg. API solo compone y traduce transportes. En Next, `ProfileEditor` coordina, `ProfileMediaEditor` presenta fotos, `ProfileImageCropper` maneja interacción y `ProfileDetailsFields` datos/visibilidad. `SecurityPanel`, `TwoFactorChallenge` y `PasskeySignIn` separan ajustes y acceso del feed.

## Datos y escrituras

El registro mantiene correo obligatorio y campos obligatorios; la personalización se difiere. `ProfileDetails` limita longitudes, diez intereses, URL HTTP(S) sin credenciales y teléfono internacional. Nombre real y datos opcionales empiezan ocultos; email/DOB/teléfono nunca aparecen en DTO público. La proyección del servidor aplica visibilidad; no depende de ocultar controles. Biografía e imágenes son públicas.

`PUT /me/profile` recibe `expectedRevision`. La revisión es un token de concurrencia EF; conflicto devuelve `profile_changed`/409. Un guardado de imagen nueva produce, en la misma transacción, actualización y publicación por avatar/portada. No hay una casilla para omitirla. Las imágenes ya adjuntas se referencian mediante metadatos separados, conservando el archivo y la instantánea del post. Guardar IDs sin cambios no duplica publicaciones. Quitar una imagen no publica un reemplazo vacío ni elimina posts previos. No hay borrado físico o retención automatizados.

Consentimiento comercial opcional: valor, fecha de cambio y versión informativa; no inicia campañas ni constituye una aceptación implícita del resto de finalidades. Los acuerdos obligatorios mantienen sus propios recibos/versiones. La revisión legal `2026-12-12.1-draft` exige revisar acuerdos antes de publicar si quedaron desactualizados; son borradores, no una certificación legal.

Cuenta genera UUID, fechas de creación/actualización/último acceso, estado `active`, rol `member` y preferencias iniciales email/in-app. Estas preferencias son metadatos; no prometen un servicio de notificaciones ni administración de roles todavía. El hash Identity no se devuelve al cliente. La fecha de nacimiento sigue siendo declarada.

## Procesamiento de imágenes

Avatar 512 × 512, portada 1500 × 500 (3:1), entrada hasta 8 MB. El cliente permite desplazamiento, zoom y teclado; recorta imágenes estáticas en canvas y envía GIF original con rectángulo normalizado. `ProfilePictureProcessor` valida límites, dimensiones y proporción y procesa con FFmpeg mediante argumentos estructurados. GIF se conserva como WebP animado, hasta 15 s, 12 fps y 8 MB de salida, más póster JPEG. El recorte se aplica a todos los fotogramas. No se admiten vídeos como foto de perfil/portada. Los archivos se sirven con comprobaciones de acceso del adaptador de medios.

`MotionImage` utiliza `picture` y un póster cuando `prefers-reduced-motion: reduce`; no introduce controles de vídeo en GIF de perfil. La marca `animated=1` selecciona esta presentación. No se añade librería de recorte ni servicio externo.

## Autenticación y recuperación

Los puertos de Application se implementan en `IdentitySecurityService` y `PasskeySecurityService`; no se construye criptografía WebAuthn propia. Identity SchemaVersion3 añade almacenamiento de passkeys. TOTP usa el proveedor autenticador nativo. La contraseña sola no crea sesión completa si requiere segundo factor; se usa la cookie temporal Identity y `/auth/two-factor`. Los diez códigos nativos son de un uso; regenerarlos invalida el conjunto anterior. Reset de contraseña no quita 2FA.

Configuración, cambio y borrado exigen sesión, CSRF y prueba de contraseña actual, además de TOTP/recuperación cuando corresponde. Los cambios de autenticador/códigos renuevan security stamp y refrescan la sesión actual. El QR se genera localmente con `qrcode` 1.5.4 (MIT, dependencia fijada y lockfile); clave y códigos quedan solo en memoria React hasta descartar/desmontar, no en localStorage ni logs. Identity guarda la clave TOTP necesaria para verificar; cifrado de almacenamiento, copias y gestión de claves de producción siguen pendientes. No registrar cuerpos de estos endpoints.

Passkeys: verificación de usuario y credencial residente requeridas, máximo diez por cuenta, nombres hasta 60 caracteres. Opciones de creación exigen reautenticación; la finalización valida desafío, cookie, sesión, actor y atestación nativa sin consumir dos veces el mismo código de recuperación. El inicio verifica la aserción nativa; desafío inválido/caducado/reutilizado responde `passkey_invalid`/400. Una passkey es acceso primario alternativo con verificación del dispositivo, no un TOTP adicional. No se recopila biometría. La retirada exige prueba fresca y propiedad.

`Security:WebOrigin` (alternativa `Web:Origin`) define origen exacto y dominio WebAuthn; valor local `http://localhost:3000`. Cross-origin desactivado, desafío de dos minutos. No alternar 127.0.0.1/localhost para crear y usar credenciales. Para un dominio real se requiere HTTPS y configuración revisada. Grupo `account-security` limitado a 60 solicitudes/minuto por IP; Identity mantiene lockout en contraseñas/códigos. No hay SMS ni eliminación automática de cuenta.

## Migración y validación

`20261213031219_ProfilePersonalizationAndAccountSecurity` es aditiva: perfil, cuenta, tipo de anuncio y tabla `AspNetUserPasskeys`. Conserva tipos text existentes de tokens/logins/teléfono al activar SchemaVersion3; no estrecha esas columnas. Development la aplica en el arranque habitual; respaldar datos y revisar migraciones antes de operar públicamente.

Integración sobre PostgreSQL temporal y correo Local; no usar secretos SMTP ni cuentas reales como fixtures. La prueba de navegador usa otra base, API5125/Next3100, imágenes sintéticas y autenticador virtual CTAP2 para probar firmas, rechazo de replay, TOTP y recuperación. No equivale a certificar Windows Hello, Safari o dispositivos físicos. Consultar `.agents/validation-report.json` para los resultados observados.

El banner de cookies consume el idioma actual del contexto de preferencias. Mientras existe un diálogo con foco atrapado se oculta visualmente y reaparece al cerrarlo; esto no cambia ni concede consentimiento.

## Guardado de acuerdos durante la edición (2026-12-13)

ProfileEditor asocia los cuatro controles requeridos al formulario de perfil mediante un ID único de React/useId y el atributo HTML form; no anida formularios. Guardar cambios valida las casillas, captura su FormData antes de deshabilitar controles y, si faltaban acuerdos vigentes, espera POST /me/agreements antes de PUT /me/profile. Un fallo de aceptación impide guardar el perfil; si el perfil falla después, el consentimiento ya registrado permanece vigente y visible. La carga de fotos sigue exigiendo los acuerdos.

AgreementReview usa bloqueo contra doble envío, conserva selección ante fallo y actualiza la caché de cuenta después de la confirmación del servidor. Configuración muestra las cuatro aceptaciones realmente devueltas por /me/agreements, fecha/versión/idioma y estado vigente. `?section=agreements` abre directamente esa sección y sobrevive a recargas. No se modifica la política, su hash o el esquema de persistencia. No se transforma aceptación obligatoria en consentimiento comercial.

El perfil incluye ShareMenu con enlace público, menú adaptable al móvil y acciones de copia/compartir.

La apertura de Mi perfil desde el feed espera a que termine la consulta de cuenta antes de decidir si requiere acceso; una carga pendiente ya no abre por error el formulario de inicio de sesión.

## Cabecera y búsqueda de relaciones (2026-12-13)

ProfilePage conserva consultas, interacción y composición de diálogos; ProfileHeader presenta exclusivamente PublicProfile. Portada 3:1, avatar superpuesto, acciones y metadatos públicos separados, franja de contadores y pestañas con iconos. Se reutilizan MotionImage/Avatar/ShareMenu/Sheet y los tokens existentes; sin dependencias nuevas. La portada sobre el pliegue solicita carga eager, manteniendo derivados y reducción de movimiento. Los estilos del buscador están aislados de la búsqueda general de descubrimiento. La biografía respeta saltos de línea; nombres, URL e intereses largos pueden partirse. En móvil estrecho las acciones pasan debajo del avatar.

GET /api/v1/profiles/{username}/people?kind=followers|following&offset=0&query=texto añade query opcional, máximo 100 caracteres antes de normalizar. El adaptador ProfileReader implementa el puerto IProfileReader: trim, retirada de @ inicial y minúsculas; coincidencia literal por username o nombre completo únicamente si ShowRealName. El filtro se aplica en PostgreSQL antes de ordenar por username y paginar (20 + 1 de detección; offset 0..100000). El transporte devuelve query_invalid para parámetros no válidos y conserva profile_unavailable. No requiere migración. El endpoint sigue siendo una lectura pública; no añade visibilidad para nombres privados, emails, teléfonos ni biografías.

PeopleList mantiene campo y espera de 250 ms. PeopleResults queda identificado por perfil/dirección/observador/consulta: cambia de primera página al buscar, evita mostrar resultados de una consulta anterior y no mantiene resultados previos durante la espera. La clave SWR incluye los mismos parámetros más offset y el identificador de la instancia de consulta; así no recupera el tamaño paginado de una visita anterior al limpiar o repetir la búsqueda. Limpiar devuelve el foco al campo. Una zona independiente desplaza resultados y conserva el buscador; estados de carga, vacío, sin coincidencias, error y reintento están localizados en los ocho idiomas. Las mutaciones de seguimiento usan bloqueo por ref, estado pendiente y reconciliación de lista/perfil; no simulan éxito al fallar. Un enlace de persona cierra el diálogo antes de navegar.

Pruebas de integración ProfilePeopleSearchTests usan PostgreSQL real con cuentas sintéticas: coincidencia fuera de primera página, ambas direcciones, nombres públicos con Unicode, @/mayúsculas, paginación filtrada, caracteres literales, exclusión de terceros, privacidad tras retirar visibilidad y parámetros inválidos. Las listas siguen usando offset: cambios concurrentes de relaciones pueden desplazar páginas; el cliente deduplica por UUID y recarga al cambiar consulta. La búsqueda literal no incluye tolerancia a errores, transliteración ni eliminación de tildes.
