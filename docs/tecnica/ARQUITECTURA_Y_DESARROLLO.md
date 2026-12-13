# Referencia técnica de BuzzUp

Actualizada: 12 de diciembre de 2026. Complementa el [README](../../README.md), el [ADR inicial](../adr/0001-first-increment.md) y la [especificación futura](../../BUZZUP_PLAN_DE_PRODUCCION.md).

## Estado implementado

Monolito modular con ASP.NET Core .NET 10, Identity, EF Core/Npgsql y PostgreSQL. Next.js 16, React 19, TypeScript, SWR y Radix Dialog forman la web. Consultar los manifiestos y lockfiles para los parches exactos. Hay un worker alojado para confirmaciones de correo; no hay consumidor de eventos de publicación, CDN de medios, cobros ni moderación operativa implementados.

## Fronteras y recorrido de una operación

```mermaid
flowchart LR
  Web[Next.js / React] -->|HTTP mismo origen| Api[Adaptador HTTP ASP.NET]
  Api --> App[Casos de uso / puertos]
  App --> Domain[Dominio e invariantes]
  Infra[Adaptadores Identity / EF Core] -. implementan .-> App
  Infra --> DB[(PostgreSQL)]
```

El navegador consulta `/api/v1/*`. Next reescribe esas rutas hacia `API_ORIGIN`, por defecto `http://127.0.0.1:5124`. Las cookies se mantienen en el origen de la web. No se habilita CORS abierto ni se entrega un token persistente al JavaScript del cliente.

| Proyecto | Responsabilidad |
| --- | --- |
| `BuzzUp.Domain` | Perfiles, posts, likes, guardados, respuestas y relaciones; reglas sin EF ni ASP.NET. |
| `BuzzUp.Application` | Casos de uso, contratos DTO y puertos. La política de registro vive en `AccountUseCases`. |
| `BuzzUp.Infrastructure` | Implementa persistencia y cuentas. Proyecta campos públicos desde consultas autorizadas. |
| `BuzzUp.Api` | Endpoints, principal autenticado, cookies, CSRF, límites y composición. |
| `apps/web` | Presentación y comportamiento de interacción; no determina permisos del servidor. |
| `tests` | Dominio, integración PostgreSQL y recorridos Playwright. |

## Identidad, privacidad y persistencia

El registro valida información declarada y crea cuenta/perfil dentro de una transacción. Identity exige confirmar el correo para entrar. Cuenta, perfil y evento de confirmación se guardan en una transacción. El puerto IVerificationEmailSender tiene adaptadores SMTP (Brevo provisional) y Local. El worker consume solo identity.email-confirmation.v1, con bloqueo PostgreSQL, reintentos y borrado de payload al completar/caducar. Local conserva la bandeja de desarrollo y permite pruebas sin red. Ver [correo transaccional](CORREO_TRANSACCIONAL.md). Las cookies de sesión son HttpOnly y SameSite Strict. Las mutaciones obtienen un token en `GET /api/v1/security/csrf` y envían `X-CSRF-TOKEN`. En HTTP local la cookie no exige Secure; un despliegue necesita HTTPS y configuración específica.

Las proyecciones públicas omiten correo y fecha de nacimiento, y solo incluyen los nombres reales si el propietario habilita su visibilidad. La web nunca reconstruye esos campos desde datos privados para otros usuarios. La fecha de nacimiento no constituye una comprobación real de edad.

Publicar usa un `requestId` estable por intento lógico y una restricción única por autor. El mismo identificador con contenido diferente produce conflicto. Post y evento outbox se guardan juntos, pero todavía no existe un consumidor de esos eventos. No prometer notificaciones procesadas.

Las operaciones de like/guardado/seguimiento establecen un booleano deseado mediante PUT. La base impide duplicados. La lectura comprueba audiencia; una URL o un guardado no concede acceso. Retirar requiere ser propietario. El cursor ordena por fecha e identificador, evitando paginación por desplazamiento.

## Superficie HTTP actual

| Área | Rutas relativas a `/api/v1` |
| --- | --- |
| Autenticación | `POST /auth/register`, `/auth/resend-confirmation`, `/auth/confirm-email`, `/auth/recover-password`, `/auth/reset-password`, `/auth/login`, `/auth/logout` |
| Cuenta | `GET /me`, `PUT /me/profile` |
| Personas | `GET /profiles/{username}`, `GET /suggestions`, `PUT /relationships/{id}/follow` |
| Feed | `GET /feed?kind=discover|following|saved&topic=...&query=...&cursor=...` |
| Publicaciones | `POST /posts`, `GET /posts/{id}`, `DELETE /posts/{id}` |
| Interacciones | `PUT /posts/{id}/like`, `PUT /posts/{id}/saved`, `GET/POST /posts/{id}/replies` |

Los errores HTTP usan Problem Details y un código estable; las traducciones del cliente están en `lib/copy.ts`. `/health/live` mide vida del proceso y `/health/ready` comprueba conexión de base. El servidor rechaza iniciar en Production mientras no se configure su operación. Esto no representa un despliegue listo por cambiar una variable.

## Organización de la interfaz

`SocialApp` compone navegación, feed, búsqueda y diálogos. `PostCard`, `ComposeForm`, `SettingsForm`, `AuthForm` y `Conversation` contienen los recorridos correspondientes. `ui.tsx` centraliza marca, avatar y el diálogo de Radix. `/post/[id]` admite acceso directo. `/ayuda` proporciona ayuda ES/EN; `/normas` contiene las normas de esta edición.

El CSS está separado por responsabilidad: `theme.css` contiene tokens/fundamentos, `social.css` la composición e interacciones, `forms.css` formularios/ayuda y `artwork.css` las ilustraciones sintéticas. `globals.css` define el orden de importación. No añadir una segunda capa de overrides contradictorios para cambiar un componente: editar su regla fuente.

Los Server Components leen cookies para iniciar idioma, tema y densidad sin una corrección visual posterior a la hidratación. Preferencias: `buzzup-locale`, `buzzup-theme`, `buzzup-density`, con vigencia de un año. No son cookies de autenticación. Los borradores usan `buzzup:draft:<accountId>` en localStorage y no se sincronizan al servidor. El formato versionado 2 guarda texto, tema, audiencia y requestId; lee también los borradores antiguos de texto plano. Cambiar cualquier campo genera otra clave; reabrir o reintentar conserva la clave del mismo contenido. Las respuestas usan borradores en memoria por cuenta/post y se descartan al recargar o cerrar sesión.

## Feed y respuesta inmediata

Las claves SWR incluyen la identidad del lector, además de filtros y cursor. Cada página mantiene una etiqueta interna `viewer`; aunque se conserve el contenido anterior al cambiar filtros, solo se muestran páginas cuyo lector coincide con la sesión actual. No reutilizar páginas privadas al salir o cambiar de cuenta. Durante el cambio se anuncia Cargando; un error muestra una recuperación explícita.

Likes y guardados aplican un parche local por identidad/post/campo antes de esperar a la red. Una referencia bloquea envíos duplicados del mismo control y el botón comunica `aria-busy`. Tras el PUT se lee el post confirmado y se actualizan únicamente los campos de la interacción correspondiente; así una respuesta de guardado no pisa un like simultáneo. Si falla el PUT se elimina el parche y se anuncia el fallo. Si el PUT terminó correctamente pero falla la lectura de confirmación, se conserva el estado confirmado por la escritura. Guardados elimina la tarjeta al desmarcar; las páginas se deduplican por id. Seguir/dejar de seguir tiene bloqueo de envíos y actualiza la caché tras confirmar la escritura. No se recarga la cuenta y la lista de sugerencias por cada like.

La conversación reutiliza como `fallbackData` un post que ya era visible para la cuenta actual, mientras comprueba el estado en el servidor. Un error de acceso reemplaza el contenido por el error. Respuestas se cargan por separado, con estados de carga/error/vacío y reintento. Las revalidaciones posteriores a escrituras confirmadas usan allSettled para no anunciar como fallida una publicación o respuesta ya creada. El cliente HTTP limita a 20 segundos el conjunto CSRF + petición y traduce también los fallos de transporte del CSRF. Un timeout de transporte no prueba que la escritura no haya llegado al servidor; publicaciones conservan su clave de idempotencia. No afirmar virtualización, streaming de vídeo ni rendimiento medido en FPS: no se implementaron en este incremento.

## Identidad visual y movimiento

Consultar el [sistema visual](SISTEMA_VISUAL.md) para logo, paleta, tipografía, medidas y curvas. La palabra BuzzUp usa Sora; el símbolo SVG es independiente de fuentes. Las ilustraciones de muestras son CSS, no archivos subidos.

Radix gestiona foco, Escape y presencia de los diálogos. Las animaciones de salida conservan el elemento hasta terminar. La preferencia de transición instantánea se fija al abrir el diálogo mediante data-instant y no cambia al pulsar Escape durante la salida. Esto evita cancelar la animación mientras Radix espera a desmontar el contenido. Reducir movimiento también elimina la animación. Solo existe un Sheet controlado: acceso, editor, perfil, búsqueda y conversación se sustituyen dentro de él; cancelar/completar el acceso desde una conversación retorna a ella. El contenido conserva su panel durante la salida; el foco vuelve al control de origen o al main si ese control desapareció.

## Ejecutar y verificar

En Visual Studio 2026 abrir `BuzzUp.sln`, seleccionar **BuzzUp - Iniciar todo** y F5, o usar `BuzzUp.Api` con el perfil http. PostgreSQL debe estar activo. Los perfiles establecen `Development:StartWeb` y `Development:OpenBrowser`. `DevelopmentWebHost` se registra solo en Development con ese flag; es un adaptador local del host, sin dependencias desde Domain/Application. Inicia Node y el CLI de Next con `UseShellExecute=false`, argumentos estructurados, cwd de apps/web y captura stdout/stderr sin otra consola. Prefiere Node de Program Files/nodejs y usa PATH como alternativa. Espera HTTP 2xx en 3000 y readiness de la API 5124 antes de solicitar el navegador al sistema.

`launchBrowser=false` deja la apertura del navegador a este servicio; el cliente se puede inspeccionar con F12. `BuzzUp.slnLaunch` contiene únicamente el inicio de la API. Se retiraron el esproj y su launch.json tras comprobar procesos Next lanzados por vsDebugServer y errores EADDRINUSE: los archivos web se conservan en carpetas de solución no ejecutables, con sus rutas y estructura. Cerrar y reabrir la solución descarga la configuración JavaScript antigua que el IDE conserve.

Antes de crear Next se comprueba tanto HTTP como la ocupación del puerto. Si 3000 está ocupado aunque el servidor no responda todavía, el host espera y no crea un segundo proceso. En Windows, DevelopmentProcessJob asigna solo el Node creado por este host a un Job Object con KILL_ON_JOB_CLOSE; si el IDE termina forzosamente la API, Windows cierra el handle y elimina su árbol Next. La cancelación normal también termina únicamente el árbol de Next creado por este servicio; no se apropia de servidores preexistentes. Se probó con un servidor local que respondía 503: no apareció otro Next y el servidor seguía vivo después de parar la API. La salida se escribe en la consola API y `.data/logs/web-startup.log`, con redacción de parámetros code/token/accountId. Los logs siguen siendo privados. El host no ejecuta npm install ni un build de producción. El script raíz `npm run dev` usa `--no-launch-profile` y gestiona sus dos procesos por separado. No ejecutar ambos modos simultáneamente.

La raíz html incorpora `suppressHydrationWarning` únicamente para atributos externos añadidos antes de React, como data-xt-extension-active de una extensión. Las pruebas inyectan ese atributo antes de hidratar, verifican ausencia del aviso y comprueban que el cambio de tema sigue funcionando. No extender la supresión a posts, formularios o datos dinámicos para ocultar diferencias de renderizado.

Para terminal y base portable/Docker, seguir el README. No reemplazar configuración global, no borrar `.data` para resolver un error de arranque ni usar credenciales locales en un despliegue.

```powershell
npm run typecheck
npm run lint
npm run format:check
npm run build:web
dotnet test
npm run test:e2e
```

Las E2E necesitan los servidores y la base en ejecución. Cubren registro, confirmación local, privacidad, persistencia, fallo y reversión de like optimista, preferencias, diálogos, ES/EN, ayuda y desbordamiento de 320 a 1920 px. Las capturas locales están en `.data/screenshots`; no son una comparación visual automática ni una auditoría completa de accesibilidad.

## Disciplina de documentación

Todo cambio de comportamiento debe actualizar la [guía de usuario](../usuario/GUIA_DE_USO.md) y la ayuda cuando corresponda. Cambios de contratos, arranque, datos o arquitectura actualizan esta referencia/ADR/README; cambios de marca y movimiento actualizan el sistema visual. La especificación sigue separando funciones activas y futuras. No publicar `.data`, mensajes, datos privados ni capturas de sesiones reales.

## Organización y codificación

Separar casos de uso, composición, persistencia, transportes, plantillas y workers por responsabilidad. No concentrar nuevas funciones en un archivo central ni fragmentar en abstracciones sin un uso concreto. El módulo de correo documenta su reparto en [correo transaccional](CORREO_TRANSACCIONAL.md).

`.editorconfig` fija UTF-8 para archivos de texto. La solución clásica `BuzzUp.sln` usa UTF-8 con BOM y CRLF para que Visual Studio reconozca nombres como «BuzzUp.Web (código)». Los textos visibles deben conservar tildes; los identificadores técnicos estables no se renombran para introducirlas. Guardar un archivo en UTF-8 no corrige por sí solo un texto ya mal codificado: comprobar también su contenido. No se reescriben en bloque archivos ajenos o generados.

Las pantallas de cuenta usan AccountPage para composición, PasswordField para visibilidad/Bloq Mayús y formularios separados para acceso, solicitud de recuperación y nueva contraseña. Confirmation conserva solo el estado de esa acción. La hoja account.css contiene su estilo y account-copy.ts y los catálogos de i18n sus traducciones en ocho idiomas. No se añadió la recuperación al componente central del feed.


## Paginación de perfiles, comentarios y reels

La primera solicitud omite `cursor`. La API también interpreta un cursor vacío o compuesto solo por espacios como inicio de la lista. Los clientes incluyen el cursor únicamente cuando la respuesta anterior contiene `nextCursor`, y lo codifican mediante `URLSearchParams`. Un cursor no vacío mal formado sigue devolviendo HTTP 400 con código `cursor_invalid`; no se reinicia silenciosamente la lista. Los cursores de perfil están ligados al username y la pestaña, los de comentarios a la publicación, y los del feed a sus filtros. La elegibilidad de lectura se vuelve a comprobar en cada solicitud.

`PaginationApiTests.cs` reproduce el fallo original y verifica inicio sin cursor/vacío/espacios, continuidad sin duplicados, final de lista y rechazo de cursores incompatibles en PostgreSQL temporal. No requiere modificar datos reales ni enviar correo por SMTP.


El feed utiliza `useActionLocks` para impedir solicitudes simultáneas de la misma acción y exponer los botones pendientes. El destino al volver desde el acceso a una conversación se conserva en estado de React; los controles visuales no dependen de leer referencias mutables durante el renderizado.


La implementación de archivos, comentarios enriquecidos, navegación compartida y Reels se detalla en [multimedia y conversaciones](MULTIMEDIA_Y_CONVERSACIONES.md). La ruta Next de subida transmite el archivo a la API; las autorizaciones y transformaciones se conservan en los adaptadores/casos de uso, sin trasladar reglas de negocio al visor.


## SDK, runtime y parches de seguridad

`global.json` establece SDK 10.0.303 como mínimo probado, `latestFeature` y `allowPrerelease=false`: selecciona la banda estable más reciente instalada dentro de 10.0, compatible con el entorno local y sin exigir 10.0.404. SDK y runtime son versiones distintas. `Directory.Build.props` fija el runtime mínimo 10.0.16; tanto Microsoft.NETCore.App como Microsoft.AspNetCore.App figuran con ese mínimo en el runtimeconfig generado. Instalar esos runtimes o un parche compatible posterior en otros equipos.

Los paquetes centrales Microsoft.AspNetCore.Identity.EntityFrameworkCore, Microsoft.AspNetCore.Mvc.Testing y Microsoft.EntityFrameworkCore.Design se alinean en 10.0.16; Identity.Core se resuelve transitivamente en 10.0.16. `dotnet-ef` usa la misma versión mediante `dotnet-tools.json`. Esta actualización responde a [GHSA-47j5-f64q-w7xc](https://github.com/advisories/GHSA-47j5-f64q-w7xc) y [GHSA-fq9x-gv3c-8fxr](https://github.com/advisories/GHSA-fq9x-gv3c-8fxr). La auditoría NuGet y TreatWarningsAsErrors permanecen activas.

Comprobaciones desde la raíz:

```powershell
dotnet --version
dotnet --list-sdks
dotnet --list-runtimes
dotnet restore BuzzUp.sln
dotnet tool restore --tool-manifest dotnet-tools.json
dotnet build BuzzUp.sln -c Release --no-restore
dotnet test BuzzUp.sln -c Release --no-restore
dotnet list BuzzUp.sln package --vulnerable --include-transitive --no-restore
```

Las pruebas de API crean y eliminan bases temporales `buzzup_test_*` con correo Local. El helper de acuerdos obtiene la versión de ILegalPolicy vigente para evitar que una fecha copiada bloquee el registro de las cuentas sintéticas. En Visual Studio, detener depuración, cerrar/reabrir la solución y recompilar permite recargar el SDK y assets NuGet tras el cambio.

## Perfil y acceso seguro

Ver [perfiles y seguridad de cuenta](PERFILES_Y_SEGURIDAD.md) para módulos, recortes/GIF, publicaciones automáticas, privacidad por campo, migración aditiva, TOTP, recuperación y passkeys nativas. La fecha de nacimiento sigue declarada y el teléfono secundario no tiene recuperación SMS.

## Descubrimiento e idiomas

Ver [descubrimiento, comentarios e idiomas](DESCUBRIMIENTO_E_IDIOMAS.md) para categorías creadas por autores, ranking público24h, hashtags, GIF populares internos, enlaces a comentarios, navegación de Reels y ocho locales de interfaz.
