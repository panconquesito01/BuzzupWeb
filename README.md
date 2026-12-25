# BuzzUp

Primera base funcional de la red social. Código en **Next.js 16 / React 19 / TypeScript** y **ASP.NET Core .NET 10 / EF Core / PostgreSQL**, con fronteras Domain → Application ← Infrastructure y una API como adaptador de entrada.

## Qué funciona

- Registro con nombres reales privados, username único, comprobación de mayoría de edad declarada y aceptación de normas.
- Confirmación y reenvío de correo con cola persistente, adaptador SMTP Brevo o bandeja local de pruebas; login y sesión en cookie HttpOnly; CSRF en mutaciones.
- Feed persistido, búsqueda de publicaciones y perfiles públicos, hashtags exactos y paginación por cursor.
- Categorías creadas o seleccionadas al publicar; top 10 de las últimas 24 horas y directorio paginado. Hashtags con sugerencias de teclado y tendencias propias.
- Publicaciones de texto, hasta cuatro imágenes o un vídeo, públicas o para seguidores; creación idempotente y retirada por su autor.
- Seguir/dejar de seguir, listas de seguidores/seguidos, likes, guardados, republicaciones y comentarios con respuestas, edición, eliminación y adjuntos protegidos.
- Recuperación de contraseña por correo con enlace de una hora, uso único y revocación de sesiones; no se cambian credenciales manualmente.
- Perfiles con editor amplio, recorte circular de avatar y portada 3:1; fotos/GIF animados, datos opcionales y visibilidad por campo. Cada nueva imagen guardada genera una publicación pública.
- Seguridad de cuenta: autenticador TOTP, diez códigos de recuperación de un uso y passkeys nativas WebAuthn. Las respuestas públicas omiten datos privados. Ver [perfil y seguridad](docs/tecnica/PERFILES_Y_SEGURIDAD.md).
- Interfaz ES/EN/PT/FR/DE/RU/ZH/JA, temas claro/oscuro y menú compartido en las páginas internas; conversaciones multimedia divididas y un único diálogo activo. Borradores de publicaciones/comentarios y archivos por cuenta, con almacenamiento persistente solo si se autoriza.
- Reels en marco 9:16, vídeo a la izquierda y comentarios a la derecha en escritorio; controles propios, pausa fuera de pantalla, navegación entre vídeos y adaptación móvil. Descargas en el menú de tres puntos según permiso del autor.
- Comentarios con acciones diferenciadas, enlaces directos que resuelven páginas posteriores y opciones de autor agrupadas.
- Publicaciones/comentarios con GIF de GIPHY; búsqueda explícita y selector de los más usados públicamente en BuzzUp, sin consultar tendencias externas. Imágenes de usuarios reutilizables siguen pendientes.
- Centro legal con 18 borradores bilingües, acuerdos separados y preferencias de cookies; documentos pendientes de revisión antes de una operación pública.
- Las bases nuevas arrancan sin cuentas ni publicaciones ficticias. Las pruebas deben usar bases aisladas.

Las ilustraciones CSS históricas eran composiciones de muestra, no archivos subidos por usuarios. No se generan cuentas ni publicaciones para mostrarlas. El incremento admite archivos locales procesados con FFmpeg; perfiles privados/solicitudes, bloques, mensajes, clubs, cobros, verificación real de edad/identidad y operación de moderación siguen pendientes. La entrega local de medios no equivale a un servicio público con CDN, antivirus, retención automatizada o almacenamiento contratado.

La API **no inicia en Production** hasta incorporar correo, configuración de despliegue y controles pendientes. Las categorías sensibles/explicitas no se habilitan por cambiar una etiqueta. Este incremento no acredita identidad ni edad: la fecha registrada es una declaración.

## Correo de confirmación

Brevo es el proveedor SMTP provisional solicitado. `BuzzUp.Api` carga `Email:Provider=Smtp` y `Email:Smtp:*` desde **.NET User Secrets** en Development. En Visual Studio: clic derecho en BuzzUp.Api → Administrar secretos de usuario. La contraseña no está en el repositorio. Reiniciar la API después de cambiar credenciales. Configuración y diagnóstico: [correo transaccional](docs/tecnica/CORREO_TRANSACCIONAL.md).

La cuenta y la solicitud de confirmación se guardan juntas; un error SMTP no elimina la cuenta. Desde Entrar se puede **Reenviar confirmación**, con un minuto de separación por cuenta y el mismo resultado visible para direcciones inexistentes, confirmadas o pendientes. Los enlaces de confirmación duran 24 horas. La recuperación usa enlaces separados de una hora; no confundir la contraseña de la cuenta con la configuración SMTP.

Para pruebas aisladas se usa `--Email:Provider=Local`; no mezclar credenciales reales con pruebas sintéticas. La suite de integración fuerza Local.

## Requisitos

Node.js 24+, npm 11, SDK .NET 10.0.303 o una banda estable posterior de .NET 10.0 seleccionada por `global.json`, runtimes .NET/ASP.NET Core 10.0.16 o parche posterior y PostgreSQL 17. Hay lockfile npm, versiones NuGet centralizadas y migración EF incluida. Los proveedores NuGet se limitan a nuget.org en este repo; no cambia la configuración global del usuario.

## Arranque

Desde la raíz del proyecto:

```powershell
npm ci
dotnet restore
npm run db:up
npm run dev
```

Web: **http://localhost:3000**. API: **http://127.0.0.1:5124**. Readiness: `/health/ready` en la API. Las migraciones se aplican automáticamente al iniciar en Development cuando `Development:InitializeDatabase` está activo. No se insertan cuentas ni publicaciones de muestra. La limpieza de fixtures antiguos está documentada en [base de datos](docs/tecnica/BASE_DE_DATOS.md#limpieza-de-cuentas-ficticias).

`npm run db:up` usa Docker Compose con PostgreSQL, volumen propio y puerto ligado a loopback. `npm run db:down` detiene ese contenedor sin borrar datos.

En esta máquina Docker devolvía errores de motor; para validar se preparó PostgreSQL portable dentro de `.data`, sin registrar un servicio del sistema. Si esos binarios locales están presentes, usar la alternativa:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/local-db.ps1 -Action start
npm run dev
```

Para detener esa instancia: el mismo script con `-Action stop`. El script solo opera el cluster `.data/postgres` y el puerto 54329. No descarga ni modifica PostgreSQL global; una copia nueva del repo puede usar Docker o una instalación propia y configurar `ConnectionStrings__BuzzUp`.

El usuario/contraseña de `appsettings.Development.json` y Compose son **credenciales locales de ejemplo**, únicamente para este entorno privado de desarrollo. No usarlas en un despliegue real.

## Iniciar desde Visual Studio

Abrir `BuzzUp.sln` en **Visual Studio 2026**, con la carga ASP.NET y desarrollo web, Node.js instalado y el SDK .NET indicado en `global.json`. La solución incluye los proyectos .NET y el código Next agrupado como carpetas de solución **BuzzUp.Web (código)**; esa carpeta permite editar los archivos y no es un segundo proyecto de arranque.

En el desplegable junto al botón de inicio, seleccionar **BuzzUp - Iniciar todo** y presionar **F5**. La API usa el perfil `http` en `127.0.0.1:5124`. Su host de desarrollo inicia Next.js en `3000` sin una consola externa, espera respuestas HTTP de ambos servicios y abre **http://localhost:3000** en el navegador predeterminado. No hace falta ejecutar npm en otra terminal. Shift+F5 detiene la API y el proceso web que esta inició.

Después de actualizar esta configuración, cerrar la solución desde Archivo → Cerrar solución y volver a abrir BuzzUp.sln para descargar cualquier proyecto JavaScript antiguo que Visual Studio conserve en memoria. Elegir el nuevo perfil **BuzzUp - Iniciar todo**. Si no aparece, establecer **BuzzUp.Api como único proyecto de inicio**, elegir **http** y F5: ese mismo proceso inicia ambos servicios. Se retiró el esproj y su launch.json porque Visual Studio seguía lanzando una segunda instancia de Next bajo el depurador JavaScript aunque el perfil compartido indicaba None. Los archivos de la aplicación permanecen en las carpetas de solución.

PostgreSQL debe estar disponible antes de F5. En esta máquina la instancia portable ya está preparada. Para comprobarla desde Ver → Terminal, situarse en `C:\Desarrollo\Personal\BuzzUp` y ejecutar `powershell -ExecutionPolicy Bypass -File scripts/local-db.ps1 -Action status`; si está detenida, usar `-Action start`. Tras clonar por primera vez, ejecutar `npm ci` desde la raíz para instalar los workspaces; el proyecto de Visual Studio no instala paquetes ni modifica el lockfile automáticamente en cada build.

Los perfiles de la API activan `Development__StartWeb=true` y `Development__OpenBrowser=true`. `launchBrowser` es false intencionalmente: `DevelopmentWebHost` abre el navegador por el sistema al terminar el arranque. El host usa directamente Node instalado y el CLI de Next; no depende del npm que resuelva el entorno de Visual Studio. La salida aparece en la consola de la API y en `.data/logs/web-startup.log`. Para depurar el cliente se puede usar F12.

La web usa el servidor de desarrollo para recompilar cambios; no ejecuta un build de producción en cada F5. Los builds de producción se validan con `npm run build:web`. Evitar ejecutar simultáneamente `npm run dev` de la raíz o servidores previos sobre los mismos puertos. El script de terminal usa `--no-launch-profile`, por lo que gestiona sus propios dos procesos sin activar este host. Si la web no arranca, revisar `.data/logs/web-startup.log`, la instalación `npm ci`, Node 24 y los puertos. Si 3000 ya está ocupado, el host espera al servidor existente y no lanza otro; si ese servidor está pausado en un depurador antiguo, detener esa sesión y reiniciar la solución.

Este host es exclusivo de Development y no cambia el hosting de producción ni las rutas de negocio. No se requiere cambiar opciones globales del depurador de Visual Studio.

## Hidratación y diagnóstico de desarrollo

Los atributos que una extensión añada al elemento html antes de hidratar (como `data-xt-extension-active="tfe"`) se toleran únicamente en esa raíz mediante `suppressHydrationWarning`. No se desactiva la validación de hidratación de los componentes hijos. Si el navegador muestra todavía el aviso anterior, recargar la página; un error nuevo de otro componente debe investigarse por separado.

Los logs de arranque muestran el ejecutable Node, PID, directorio y salida de Next. Se redactan parámetros de confirmación comunes, pero los archivos de `.data` siguen siendo privados: no publicarlos ni subirlos completos sin revisar. Ante un error copiar el mensaje concreto y las últimas líneas de `.data/logs/web-startup.log`; no modificar archivos internos de Node ni desactivar todas las excepciones del depurador.

## Confirmar una cuenta local

Después de registrar una cuenta, el adaptador local escribe un mensaje en `.data/mail/<accountId>.json`, con destinatario y `verificationUrl`. Abrir ese enlace en el navegador, confirmar y entrar. El mensaje no sale por Internet ni se presenta como un proveedor de correo de producción.

```powershell
Get-ChildItem .data/mail
Get-Content .data/mail/<accountId>.json
```

`.data` está ignorada por Git e incluye base, correo y capturas locales. No compartirla: los mensajes contienen enlaces de confirmación y la base puede incluir datos privados introducidos al probar.

## Validación

```powershell
dotnet test
npm run typecheck
npm run lint
npm run build:web
npx playwright install chromium
npm run test:e2e
```

Las pruebas .NET de integración requieren PostgreSQL disponible y un usuario local con permiso de crear/eliminar **bases temporales de prueba**. Cada caso crea su base `buzzup_test_<guid>`, aplica la migración y la elimina; no limpia la base principal. Se puede cambiar la conexión de administración con `BUZZUP_TEST_CONNECTION`.

Las E2E requieren web/API levantadas en los puertos de desarrollo. Crean cuentas sintéticas y retiran los posts que generan. La confirmación usa archivos de la bandeja local. Capturas de escritorio, móvil y oscuro en `.data/screenshots`.

## Organización

Para abrir PostgreSQL y consultar sus tablas, seguir la [guía de conexión de base de datos](docs/tecnica/BASE_DE_DATOS.md).

Documentación de la versión implementada: [guía de uso](docs/usuario/GUIA_DE_USO.md), [referencia técnica](docs/tecnica/ARQUITECTURA_Y_DESARROLLO.md) y [sistema visual/logo](docs/tecnica/SISTEMA_VISUAL.md). La web incluye ayuda en ocho idiomas en `/ayuda`. Estos documentos se mantienen junto a los cambios de código; el plan general conserva las funcionalidades futuras.

`src/BuzzUp.Domain`: invariantes sin framework. `src/BuzzUp.Application`: casos de uso/puertos/DTOs. `src/BuzzUp.Infrastructure`: Identity, PostgreSQL y consultas. `src/BuzzUp.Api`: HTTP, cookies, CSRF y composición. `apps/web`: interfaz. `tests`: dominio, integración y navegador.

Los siguientes módulos se separarán conforme aparezcan sus casos de uso; no se crearon proyectos vacíos por cada función futura. La publicación y su evento outbox se guardan juntos. El worker de confirmación consume únicamente eventos de correo de identidad; los eventos de publicación no tienen consumidor todavía.

[Plan completo](BUZZUP_PLAN_DE_PRODUCCION.md) · [Decisiones técnicas](docs/adr/0001-first-increment.md) · [Instrucciones de agentes](AGENTS.md) · [Skills](.agents/SKILLS.md).


## Multimedia, comentarios y Reels

Consulta [multimedia y conversaciones](docs/tecnica/MULTIMEDIA_Y_CONVERSACIONES.md) para los límites, dependencias, permisos y diagnóstico de cargas. Visual Studio aplica la migración aditiva de adjuntos al reiniciar con **BuzzUp - Iniciar todo**. No se necesita recrear la base de datos.

El botón **GIF** abre el buscador GIPHY; la clave Web se configura fuera del repositorio con `Gifs:Giphy:WebApiKey` en User Secrets. La búsqueda y reproducción consultan directamente al proveedor; los comentarios guardan su identificador, no una copia del archivo. El menú de descargas respeta la elección del autor; no es protección contra capturas o copias realizadas por quien ya puede visualizar el contenido.


Al abrir comentarios, el reproductor de fondo se pausa y el visor toma la posición del mismo vídeo. El coordinador evita que el feed siga sonando detrás del diálogo. Al cerrar, el fondo conserva la posición y permanece pausado.

Los vídeos usan controles propios de BuzzUp con saltos de ±10 segundos. Reels permite rueda sobre el vídeo y ↑/↓; los comentarios se desplazan por separado. El sonido elegido se conserva entre vídeos y, con cookies funcionales, entre visitas. Los GIF solo tienen pausa/reanudación de animación. Consulta la guía de uso para atajos y reproducción con sonido.

Descubrimiento e idiomas: [guía técnica](docs/tecnica/DESCUBRIMIENTO_E_IDIOMAS.md). Los seis catálogos nuevos contienen traducciones iniciales con etiquetas principales revisadas; requieren revisión lingüística antes de un lanzamiento público. Los 18 borradores legales y los correos de confirmación/recuperación cubren los ocho idiomas; los enlaces conservan la elección sin exigir cookies opcionales. El cambio de idioma no traduce contenido de usuarios.

Editor de publicación ampliado y desplegables unificados: consulta [sistema visual](docs/tecnica/SISTEMA_VISUAL.md). Los documentos legales continúan como borradores pendientes de revisión profesional.

Correcciones de interacción: Guardar cambios del perfil guarda también los acuerdos pendientes seleccionados; Configuración muestra sus aceptaciones. Los GIF publicados respetan tamaño/proporción de origen dentro de la pantalla, la descripción precede a los medios y Compartir permite republicar contenido público o compartir el enlace de un perfil. Detalle en las guías de [perfiles](docs/tecnica/PERFILES_Y_SEGURIDAD.md) y [multimedia](docs/tecnica/MULTIMEDIA_Y_CONVERSACIONES.md).

Visor ampliado: pulsar una imagen/GIF abre el archivo elegido con comentarios; galerías con flechas, miniaturas, teclado y deslizamiento móvil. Conserva el borrador de respuesta y el archivo al volver desde acceso. Ver [guía multimedia](docs/tecnica/MULTIMEDIA_Y_CONVERSACIONES.md).

Buscador de GIF rediseñado: panel modal adaptable, búsqueda fija, rueda/tacto funcional, columnas estables al cargar más, reintentos sin perder resultados y preview silencioso por hover/foco. Guías de usuario y multimedia actualizadas.

La edición de publicaciones desde feed, perfil y visor permite cambiar texto, GIF, archivos y visibilidad, conserva interacciones y detecta cambios simultáneos. Consulta [la implementación y sus límites](docs/tecnica/EDICION_DE_PUBLICACIONES.md). La migración EditablePosts se aplica con la inicialización de desarrollo al reiniciar la API.

El título de las publicaciones es opcional y aparece en negrita. Las fotos admiten recorte/giro/ajustes antes de publicar; comentarios y respuestas distinguen acciones y contexto. Consulta [el alcance y los límites](docs/tecnica/COMENTARIOS_Y_EDICION_DE_FOTOS.md). OptionalPostTitles se aplica al reiniciar la API con la inicialización de desarrollo.

La retirada de publicaciones usa una confirmación accesible de BuzzUp con errores y reintento. No se permiten alert/confirm/prompt nativos en la UI: npm run lint lo comprueba y npm run test:ui-dialogs valida la regla.

### Perfil y conexiones

Cabecera reorganizada con portada 3:1, avatar, acciones, datos públicos e intereses separados y contadores interactivos. Las listas de seguidores/seguidos permiten buscar por username o nombre público en todas sus páginas, con limpieza, estados vacíos y reintento. Ver [guía de uso](docs/usuario/GUIA_DE_USO.md) y [contrato de perfiles](docs/tecnica/PERFILES_Y_SEGURIDAD.md).

### Configuración organizada y archivos proporcionales

Configuración ofrece búsqueda por opciones, navegación con historial y cinco secciones con ayudas de guardado. El feed ajusta fotos/vídeos/GIF individuales a sus proporciones y muestra completas las imágenes de galerías. Detalles en [guía de uso](docs/usuario/GUIA_DE_USO.md) y [sistema visual](docs/tecnica/SISTEMA_VISUAL.md).

### Galerías y notificaciones

Las publicaciones con varias fotos usan carrusel con fondo difuminado, flechas, puntos y gesto. El avatar superior abre el menú de cuenta. La campana incluye actividad social persistente en tiempo real, reconexión, filtros y lectura sincronizada; preferencias en Configuración → Notificaciones. El panel usa una sola zona de desplazamiento y los selectores mantienen su altura al recorrer opciones. Reiniciar la API de desarrollo aplica las migraciones SocialActivityNotifications y NotificationRealtimeSignals antes de usar estos endpoints. Ver [documentación técnica](docs/tecnica/NOTIFICACIONES_Y_NAVEGACION.md).


## Evaluación en MonsterASP.NET

La conexión alojada se configura en el servidor, en `../private/buzzup.settings.json` mediante `ConnectionStrings:BuzzUp`; la conexión de Visual Studio permanece local. El perfil Evaluation valida HTTPS y configuración externa; el acceso usa únicamente las cuentas de BuzzUp. Conserva claves, medios y bandeja de correo fuera de `wwwroot`. Production sigue bloqueado. `node scripts/prepare-monster.mjs` prepara paquetes locales de API, web y ajustes privados sin subirlos. El respaldo inicial contiene el esquema y las migraciones, sin cuentas locales. El paquete inicial usaba correo Local. Ahora el generador exporta Brevo SMTP y GIPHY Web de User Secrets a `/private/buzzup.services.json`, limitado a las secciones Email y Gifs; rechaza servicios incompletos. `node scripts/prepare-monster.mjs --api-only` prepara la primera actualización de API y servicios sin recompilar la web; después `node scripts/prepare-monster-services.mjs` permite actualizar solo ese JSON. Conservar el archivo principal con la conexión PostgreSQL y las carpetas privadas del servidor; reiniciar la API después de cambiar servicios. Consulta [los pasos de publicación manual](docs/tecnica/DESPLIEGUE_MONSTER.md) antes de subir archivos. Los paquetes, ajustes y respaldos de `.data` no se versionan.

## Despliegue desde GitHub

El workflow `.github/workflows/monster-deploy.yml` compila y publica API/web mediante WebDeploy. La configuración inicial, los ocho secretos, el control del esquema y el bloqueo de gasto adicional están explicados en [la guía paso a paso](docs/tecnica/DESPLIEGUE_AUTOMATICO.md). El primer despliegue es manual desde Actions; los pushes solo publican después de activar `MONSTER_AUTO_DEPLOY=true`. Los archivos privados del servidor se conservan y no se exportan desde User Secrets al pipeline.

Seguridad, límites de uso, denuncias, bloqueos, moderación, eliminación de cuenta y limpieza automática: [guía técnica](docs/tecnica/SEGURIDAD_Y_MODERACION.md). Falta un desafío contra bots y confirmar el alojamiento antes de una apertura pública.
