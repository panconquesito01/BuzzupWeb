# Publicar BuzzUp manualmente en MonsterASP.NET gratuito

Este procedimiento prepara un despliegue de evaluación que usa el registro y el inicio de sesión de BuzzUp, sin autenticación Basic adicional. No habilita Production ni contenido restringido. El plan Free admite desarrollo/evaluación, no operación comercial ni tratamiento de datos personales de producción: [condiciones de Monster, 3.2](https://www.monsterasp.net/Terms/). El proveedor también excluye contenido sexual explícito; la decisión de producto de BuzzUp sigue pendiente de un proveedor compatible para ese alcance.

Si ya instalaste BuzzUp, usa [la actualización de la instalación](#actualizar-una-instalación-para-retirar-el-acceso-adicional). Para recuperar las publicaciones locales usa [la migración con datos](#migrar-las-cuentas-y-publicaciones-que-estaban-en-local), con `buzzup-con-datos.dump`; la copia inicial `buzzup.dump` solo contiene el esquema.

## Archivos locales

El respaldo verificado está en `C:\Desarrollo\Personal\BuzzUp\.data\deploy\monster\database\buzzup.dump`.
Los paquetes de subida se generan en `C:\Desarrollo\Personal\BuzzUp\.data\deploy\monster\packages` mediante:

```powershell
node scripts/prepare-monster.mjs
```

El generador toma las secciones permitidas de los User Secrets de BuzzUp.Api para preparar Brevo SMTP y GIPHY Web. Rechaza claves ausentes o incompletas; no cambia silenciosamente a Local. No exporta la conexión local, las rutas locales de FFmpeg ni las credenciales antiguas de acceso Basic.

El generador compila .NET en Release para Windows x86 con runtime propio y Next.js en modo standalone; no publica ni sube archivos. Requiere Node 24+, .NET del proyecto, PowerShell 7, clientes PostgreSQL para preparar el respaldo y FFmpeg/FFprobe ya instalados en PATH. Usa una salida Next separada `.next-monster`. La conexión web hacia la API se fija al compilar como `https://buzzup-api.runasp.net`; si cambias ese dominio, ajusta el generador y vuelve a compilar.

| Archivo | Sitio y carpeta donde extraer su contenido |
| --- | --- |
| `buzzup.dump` | Databases → `db89828` → Backups; subir y luego restaurar |
| `buzzup-api-private.zip` | Sitio `buzzup-api.runasp.net`, carpeta `/private` |
| `buzzup-api.zip` | Sitio `buzzup-api.runasp.net`, carpeta `/wwwroot` |
| `buzzup.services.json` | Sitio API, subir directamente a `/private`; incluye Brevo y GIPHY |
| `buzzup-web-private.zip` | Sitio `buzzup-web.runasp.net`, carpeta `/private` |
| `buzzup-web.zip` | Sitio `buzzup-web.runasp.net`, carpeta `/wwwroot` |

Las carpetas `/private` y `/wwwroot` deben ser hermanas. Los ZIP privados no deben subirse, guardarse ni extraerse en `/wwwroot`. Contienen configuración de servidor; mantenerlos fuera de Git y de enlaces públicos. El generador ya no crea ni exige una contraseña compartida de evaluación. Los campos antiguos `Hosting:EvaluationCredentials` y `BUZZUP_EVALUATION_CREDENTIALS`, si siguen en los JSON de una instalación anterior, se ignoran; no es necesario reemplazar los archivos privados para retirar la barrera.

## 1. Restaurar la base alojada

1. En Monster entra a **Databases → db89828.databaseasp.net → Backups**.
2. Pulsa **Upload backup**, selecciona `buzzup.dump` y espera hasta que termine.
3. En la fila del archivo pulsa **Restore**. Mantén marcada la copia de seguridad previa.
4. Revisa que el destino sea `db89828` y que siga siendo la base vacía preparada para BuzzUp: restaurar reemplaza su contenido. Confirma y pulsa **Restore backup**.
5. Comprueba en **Tables** que hay 24 tablas. En **Run SQL** puedes ejecutar:

```sql
SELECT count(*) AS migrations FROM "__EFMigrationsHistory";
SELECT count(*) AS users FROM "AspNetUsers";
SELECT count(*) AS posts FROM "Posts";
SELECT count(*) AS notification_triggers FROM pg_trigger WHERE tgname = 'buzzup_activity_change';
```

Resultado esperado: 11 migraciones, 0 usuarios, 0 publicaciones y 9 triggers. El dump se generó aplicando las migraciones en una base temporal vacía y restaurándolo en otra base temporal. No contiene las dos cuentas personales locales, sus publicaciones, ni archivos subidos. No subir los respaldos de `.data/maintenance`.

[Restauración oficial de PostgreSQL](https://help.monsterasp.net/databases/postgresql/backup-restore).

## 2. Configurar la conexión de la API

1. En **Databases → db89828 → Overview → Local access**, consulta la conexión y la contraseña. Es la conexión interna entre los sitios de Monster y su PostgreSQL; no requiere habilitar Remote access para el navegador.
2. En **Websites → buzzup-api.runasp.net → Files**, ve a la raíz del sitio. Usa WebFTP/SFTP desde Deploy si el administrador de archivos solo muestra `/wwwroot`.
3. Crea `/private` si no existe, entra allí y sube/extrae `buzzup-api-private.zip`.
4. Abre para editar `/private/buzzup.settings.json`. Sustituye `CONFIGURAR_EN_MONSTER` por la contraseña real o reemplaza la conexión completa por la de **Local access**, respetando el formato JSON.

```json
"ConnectionStrings": {
  "BuzzUp": "Host=db89828.databaseasp.net;Port=5432;Database=db89828;Username=db89828;Password=CONTRASENA_DEL_PANEL"
}
```

La aplicación sigue leyendo `GetConnectionString("BuzzUp")`. En Evaluation carga este archivo privado; variables de entorno como `ConnectionStrings__BuzzUp` y argumentos tienen prioridad. No modificar `appsettings.Development.json`: esa conexión es para Visual Studio y se excluye del paquete. No colocar la conexión en Next.js, variables `NEXT_PUBLIC_*` o GitHub.

Conserva los valores de `Hosting`, `Web` y `AllowedHosts` que generó el paquete. Comprueba que en `/private/tools` están `ffmpeg.exe` y `ffprobe.exe`. La API creará `/private/keys`, `/private/media` y `/private/mail`; esas carpetas deben permitir escritura y preservarse en posteriores publicaciones. No reemplazar claves ni archivos existentes durante una actualización.

## 3. Subir la API compilada

1. En el mismo sitio `buzzup-api.runasp.net`, entra a `/wwwroot`.
2. Sube y extrae `buzzup-api.zip` directamente allí. `BuzzUp.Api.exe` y `web.config` deben quedar en `/wwwroot`, no dentro de una subcarpeta adicional.
3. El paquete está preparado para ASP.NET Core **x86** e IIS in-process. Mantén el sitio con ASP.NET Core x86 en **Scripting**. No cambies a Development para evitar un error de configuración.
4. Conserva HTTPS y su redirección activados.
5. Abre `https://buzzup-api.runasp.net/health/ready`. No debe aparecer un cuadro de autenticación del navegador.
6. Debe responder `{"status":"ready"}`. Si responde 500/503, consulta **Logs**. Los endpoints de cuenta siguen respondiendo 401 sin sesión de BuzzUp, pero sin enviar un desafío Basic al navegador. La API rechaza arrancar con la contraseña de PostgreSQL sin configurar.

En Evaluation, la API aplica las migraciones pendientes al arrancar, pero no crea cuentas. Para conservar datos existentes, restaura primero el respaldo. Production continúa bloqueado.

## 4. Subir la web compilada

1. En **Websites → buzzup-web.runasp.net → Files**, extrae `buzzup-web-private.zip` dentro de `/private`.
2. Debe quedar `/private/buzzup-web.settings.json`. Contiene `API_ORIGIN=https://buzzup-api.runasp.net`. No lleva credenciales PostgreSQL. Opcional: `API_PROXY_KEY` y `CLIENT_IP_HEADER`, explicados en [seguridad y moderación](SEGURIDAD_Y_MODERACION.md#dirección-del-visitante).
3. En `/wwwroot`, sube y extrae `buzzup-web.zip`. Allí deben quedar `web.config`, `start.cjs`, `apps` y `node_modules`.
4. El archivo de IIS inicia Node mediante HttpPlatform y usa el puerto dinámico asignado por Monster; no configurar localhost:3000 en el servidor. El proceso carga los ajustes privados y arranca el servidor standalone.
5. Abre `https://buzzup-web.runasp.net`. La interfaz debe aparecer directamente y permitir usar el registro o inicio de sesión de la plataforma.

[Node.js en Monster](https://help.monsterasp.net/websites/frameworks/nodejs), [carpeta privada para claves](https://help.monsterasp.net/websites/configuration/data-protection-keys).

## 5. Verificar la evaluación

- Usar identidades y archivos sintéticos. La base alojada comienza vacía; los datos locales permanecen en tu equipo.
- El paquete inicial usaba `Email:Provider=Local`: no envía correos por Internet. Al registrar una cuenta de evaluación, su enlace de confirmación queda en un JSON dentro de `/private/mail`, accesible solo por administración de archivos. Ábrelo localmente y usa `verificationUrl`; no lo publiques.
- Para activar Brevo y GIPHY juntos, aplicar [la actualización de servicios](#actualizar-los-servicios-configurados). No copiar credenciales al chat o a Git. Los navegadores no se conectan al SMTP ni reciben su contraseña.
- La clave Web de GIPHY se entrega al navegador mediante `/api/v1/gifs/config`, como requiere la búsqueda directa actual. La clave SMTP y la conexión de PostgreSQL nunca se devuelven en ese endpoint. El contenido mantiene el límite `pg`.
- Comprobar registro, confirmación, login, recarga y cierre de sesión.
- Abrir dos sesiones con cuentas de evaluación distintas y comprobar que un like, comentario o seguimiento aparece en las notificaciones sin recargar ni esperar 30 segundos.
- Subir una imagen vertical, una horizontal y un vídeo MP4 corto. Comprobar publicación, reproducción, perfil y persistencia tras reiniciar el proceso del sitio. No dar por probadas las cargas grandes ni la capacidad con muchos usuarios: el plan gratuito tiene 256 MB por sitio y FFmpeg puede alcanzar sus límites.
- Verificar que las rutas de `/private`, las claves y los JSON de configuración no sean accesibles mediante la URL pública.

Preparar paquetes y pasar pruebas locales no demuestra que ya funcionen en Monster. Este procedimiento no publica por sí mismo, no verifica capacidad de producción ni sustituye las comprobaciones del servidor. No subir toda la carpeta del proyecto, `.git`, User Secrets, `.env` locales o `.data`.


## Actualizar una instalación para retirar el acceso adicional

1. Usa los nuevos `buzzup-api.zip` y `buzzup-web.zip` de `.data/deploy/monster/packages`. No vuelvas a restaurar `buzzup.dump` para este cambio de código.
2. En el sitio de la API, sube `app_offline.htm` a `/wwwroot` antes de extraer el nuevo ZIP: IIS detiene la API y libera sus archivos. Sobrescribe el contenido de `buzzup-api.zip` y después retira únicamente `app_offline.htm` para reactivar la API.
3. En el sitio de la web, extrae el nuevo `buzzup-web.zip` en `/wwwroot`, sobrescribiendo los archivos anteriores. Reinicia su proceso Node desde el panel para descargar la versión antigua del proxy.
4. Conserva `/private` en ambos sitios: no reemplaces la conexión PostgreSQL, los ajustes SMTP/GIPHY, las claves de sesión, los medios ni la bandeja local. Los campos obsoletos de acceso Basic son ignorados por el código nuevo.
5. Comprueba desde una ventana privada que la web abre sin desafío del navegador y que `/health/ready` responde sin esa contraseña. Para publicar, comentar, acceder a tu cuenta y otras operaciones protegidas sigue siendo necesario iniciar sesión normalmente en BuzzUp. HTTPS, cookies seguras, CSRF, límites y permisos por recurso permanecen activos.

## Migrar las cuentas y publicaciones que estaban en local

La copia inicial `buzzup.dump` solo llevaba el esquema. Para la migración solicitada se prepararon dos archivos adicionales dentro de `.data/deploy/monster/packages`:

| Archivo | Destino |
| --- | --- |
| `buzzup-con-datos.dump` | Backups de PostgreSQL `db89828`, subir y restaurar con copia de seguridad previa |
| `buzzup-media.zip` | API, extraer directamente en `/private/media` |

El respaldo con datos contiene las dos cuentas reales locales, 14 publicaciones (13 activas y una retirada), 4 comentarios y 16 registros de medios. Se comprobaron 21 archivos físicos, incluidos posters, y se verificó el ZIP. No contiene las cuentas ficticias eliminadas ni publicaciones `IsSample`. La restauración de prueba conservó nueve triggers de notificaciones y no había correos pendientes con enlaces de localhost.

El propietario confirmó que no creó cuentas ni publicaciones nuevas en Monster. Restaurar esta copia reemplaza los datos del destino: si esa condición cambia, hay que preparar una fusión, no restaurar a ciegas. Antes de la restauración, coloca `app_offline.htm` en la API y mantén la copia de seguridad previa del panel. Extrae también los medios antes de reactivar la API. El ZIP lleva archivos directamente, sin una carpeta adicional `media`.

No subir el dump de datos a `/wwwroot`, ni compartirlo: contiene información privada de las cuentas. No copiar las claves Data Protection locales ni la bandeja de correos. Conserva las claves del servidor. Inicia sesión de nuevo con el correo y la contraseña de tu cuenta; una passkey registrada para localhost no se puede usar en el dominio alojado y requiere registrar una nueva para ese dominio. Las audiencias, retiradas, permisos de descarga y datos de perfil se conservan; la migración no hace público contenido privado ni reactiva la publicación retirada.

Los GIF externos siguen necesitando configurar la clave GIPHY en el archivo privado de la API; no se descargaron archivos de GIPHY para preparar esta migración. Los mensajes transaccionales requieren la configuración de correo correspondiente.

## Actualizar los servicios configurados

El problema del paquete inicial era de configuración: los User Secrets de Development no se cargan automáticamente en Evaluation. El host actualizado lee, por orden de prioridad creciente, la configuración base, `/private/buzzup.settings.json`, el nuevo `/private/buzzup.services.json`, variables de entorno y argumentos. Las rutas de claves, medios, bandeja y herramientas se fijan al directorio privado del servidor.

El archivo de servicios solo admite las secciones `Email` y `Gifs`; cualquier sección de conexión, host, origen o almacenamiento impide el arranque. Es opcional para conservar instalaciones antiguas que tienen sus servicios en `buzzup.settings.json`. Si existe, sus valores prevalecen sobre los de ese archivo. No contiene un reemplazo de la base ni de las claves Data Protection.

Para generar la primera actualización, desde la raíz del repositorio:

```powershell
node scripts/prepare-monster.mjs --api-only
```

Prepara `buzzup-api.zip`, `buzzup.services.json` y `app_offline.htm` en `.data/deploy/monster/packages`, sin recompilar la web, restaurar la base ni volver a empaquetar FFmpeg. El informe `services-update.json` identifica la compilación y mantiene `deployed: false` hasta una comprobación externa. No sube archivos al hosting.

1. En el sitio API, subir `app_offline.htm` a `/wwwroot` para detener el proceso durante el reemplazo.
2. Subir y extraer **el nuevo** `buzzup-api.zip` directamente en `/wwwroot`, reemplazando sus archivos.
3. Subir **solo** `buzzup.services.json` a `/private` del sitio API. No colocarlo en `wwwroot` ni en el sitio web. Conservar `/private/buzzup.settings.json`, su contraseña PostgreSQL y las carpetas `keys`, `media` y `tools`. No extraer encima el ZIP privado inicial, que lleva una conexión de ejemplo.
4. Retirar `/wwwroot/app_offline.htm` y abrir `/health/ready` en la API. Debe responder `{"status":"ready"}`.
5. Recargar BuzzUp y abrir el buscador GIF. `/api/v1/gifs/config` debe mostrar `enabled: true` desde la API y desde el dominio web. Que exista una clave no acredita que el proveedor la acepte; comprobar una búsqueda real.
6. Solicitar nuevamente recuperación de contraseña de una cuenta propia ya confirmada y revisar Brevo. Los mensajes completados con el proveedor Local no se reenvían solos. Si Brevo rechaza la IP de salida del servidor con 525, autorizar únicamente la del intento reconocido, no las de los visitantes.

Una vez instalada la API que admite el archivo separado, futuros cambios de credenciales solo requieren:

```powershell
node scripts/prepare-monster-services.mjs
```

Subir su `buzzup.services.json` a `/private` de la API y reiniciar el proceso; no hay recarga automática ni hace falta otra compilación. El generador completo también incorpora este archivo al ZIP privado de nuevas instalaciones. Los secretos se leen de `%APPDATA%/Microsoft/UserSecrets/BuzzUp.Api-local-development/secrets.json`; el exportador acepta su formato plano o anidado y no imprime valores.

### Revisión de los demás servicios existentes

- **PostgreSQL:** conserva `ConnectionStrings:BuzzUp` del servidor. La actualización no restaura tablas, cuentas o publicaciones.
- **Notificaciones:** usan PostgreSQL LISTEN/NOTIFY y SSE; no requieren una clave externa. Conservan el mismo origen HTTPS de la web, heartbeats y reconexión. Validar con dos sesiones y acciones reales después de subir la API.
- **Imágenes, vídeo y GIF propios:** conservan `/private/media` y `/private/tools/ffmpeg.exe` y `ffprobe.exe`; no copiar rutas locales de Windows. Verificar una carga y reproducción desde la web después de actualizar.
- **Enlaces de correo, CSRF y passkeys:** usan `Web:Origin` y `Security:WebOrigin` del hosting, sin localhost. Las passkeys de localhost no migran al dominio público. Las claves Data Protection existentes se mantienen.
- **Web:** el origen de API en `/private/buzzup-web.settings.json` sigue siendo `https://buzzup-api.runasp.net`; esta actualización no necesita reemplazar el paquete web.

La configuración no añade proveedores de pagos, almacenamiento remoto, SMS, traducción en tiempo real ni inteligencia artificial: no estaban conectados. No equivale a acreditar entrega SMTP, capacidad del plan gratuito o disponibilidad continua.

## Validación

Pasaron 106 pruebas backend y cuatro del exportador de servicios. Se verificaron el aislamiento de ajustes, el rechazo de secciones ajenas, la prioridad de argumentos y la ausencia de contraseña SMTP en el endpoint público. La prueba de la API real en entorno Evaluation comprueba: readiness y feed públicos sin desafío Basic, registro con CSRF disponible y operaciones de cuenta/publicación protegidas por la sesión normal. El build de Next y ESLint pasaron en la actualización anterior; la actualización de servicios no modifica la interfaz. La API actual compila en Release x86 y se inspeccionó su ZIP: no contiene ajustes privados ni credenciales de proveedores en archivos de texto. La actualización de la web se validó desde un paquete extraído en otra carpeta y sin enviar Authorization: inicio, acceso y ajustes en inglés respondieron 200 sin desafío Basic; la ruta del JSON privado respondió 404. La subida multipart conservó cookie y CSRF hacia un receptor de prueba. El respaldo con datos se restauró en una base PostgreSQL temporal local y el ZIP de medios se comprobó contra los registros de esa copia. Estas verificaciones no aplican por sí mismas la actualización en Monster; la subida manual y la restauración del servidor siguen pendientes.

En la comprobación actual, API `/health/ready` y página web respondieron 200; ambos dominios todavía informaban GIPHY deshabilitado antes de la subida manual. La clave local de GIPHY devolvió 200 con resultados en una búsqueda real. El intento STARTTLS/autenticación SMTP desde el equipo local recibió 525; no se envió ningún correo ni se probó el acceso SMTP desde Monster. Tras subir la actualización faltan la búsqueda GIF desde el navegador, la entrega de correo y los recorridos alojados de carga/notificación.

## Automatizar futuras publicaciones

La instalación manual puede mantenerse y recibir actualizaciones desde GitHub Actions sin volver a subir ZIP privados. Seguir [la configuración paso a paso](DESPLIEGUE_AUTOMATICO.md). Las credenciales de WebDeploy de los dos sitios se guardan como GitHub Secrets y la versión de esquema confirmada como Variable; el flujo no restaura la base ni modifica los JSON privados.
