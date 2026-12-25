# Despliegue de BuzzUp desde GitHub Actions a Monster

La automatización está preparada en `.github/workflows/monster-deploy.yml`. Requiere activar WebDeploy y registrar los accesos en GitHub; crear estos archivos no activa ni ejecuta una publicación. El primer despliegue se inicia con un botón. Las publicaciones por push se activan después con una variable.

## 1. Obtener los accesos de Monster

1. Entra al panel Monster → Websites → `buzzup-api.runasp.net` → Deploy.
2. En la tarjeta **Visual Studio access**, activa **WebDeploy: Enabled**.
3. Localiza **Server**, **Site**, **Login** y **Password**. Es la contraseña de publicación de ese sitio, no la de PostgreSQL, Brevo ni tu cuenta de BuzzUp.
4. Repite para `buzzup-web.runasp.net`. Los dos sitios tienen accesos independientes.
5. Usa Test connection si aparece en esa tarjeta. No publiques capturas que muestren contraseñas.

No necesitas conectar el repositorio mediante el Git deploy del panel ni crear un webhook Premium. GitHub compila y sincroniza las salidas mediante Web Deploy. [Guía oficial de Monster](https://help.monsterasp.net/websites/git-deploy/github-actions), [sincronización desde Windows](https://help.monsterasp.net/websites/deploy/command-line).

## 2. Guardar ocho secretos en GitHub

Abre [BuzzupWeb → Settings → Secrets and variables → Actions](https://github.com/panconquesito01/BuzzupWeb/settings/secrets/actions). En **Secrets**, pulsa **New repository secret** una vez por fila. Escribe exactamente el nombre de la izquierda y pega únicamente el valor correspondiente.

| Nombre del secreto | Valor del panel Monster |
| --- | --- |
| `MONSTER_API_SERVER` | Server de la API; HTTPS y puerto 8172, copiado del panel |
| `MONSTER_API_SITE` | Site de la API: `site120414` |
| `MONSTER_API_USERNAME` | Login de la API, tal como aparece en el panel |
| `MONSTER_API_PASSWORD` | Password de WebDeploy de la API |
| `MONSTER_WEB_SERVER` | Server del sitio web, copiado del panel |
| `MONSTER_WEB_SITE` | Site de la web: `site120415` |
| `MONSTER_WEB_USERNAME` | Login de la web, tal como aparece en el panel |
| `MONSTER_WEB_PASSWORD` | Password de WebDeploy de la web |

No colocar las contraseñas en Variables, en el YAML ni en un commit. No introducir SMTP, GIPHY o la cadena PostgreSQL en estos ocho campos. El publicador conserva los archivos que ya existen en `/private` de cada sitio. El Server esperado tiene el host `site120414.siteasp.net` o `site120415.siteasp.net`, respectivamente; se construye internamente `/msdeploy.axd?site=...` y se valida TLS sin aceptar certificados no confiables.

## 3. Confirmar el esquema de PostgreSQL

En Monster → Databases → `db89828` → Run SQL, ejecutar esta consulta de lectura:

```sql
SELECT "MigrationId"
FROM "__EFMigrationsHistory"
ORDER BY "MigrationId" DESC
LIMIT 1;
```

Para el código actual debe devolver:

```text
20261215204902_NotificationRealtimeSignals
```

En GitHub → Settings → Secrets and variables → Actions → **Variables** → **New repository variable**, crear:

| Nombre | Valor |
| --- | --- |
| `MONSTER_SCHEMA_VERSION` | La versión anterior, únicamente si coincide con el resultado SQL |
| `MONSTER_AUTO_DEPLOY` | `false` para comenzar con publicación manual |

Si el resultado no coincide, no inventar una versión para pasar el control. Hay que revisar y aplicar el SQL de las migraciones pendientes con copia previa y luego actualizar la variable. El pipeline valida que la versión declarada coincide con el código; no contacta con la base alojada ni aplica/restaura datos por sí mismo. Este control es una confirmación del responsable, no una lectura automática del esquema remoto.

## 4. Mantener el gasto adicional bloqueado

GitHub → foto de usuario → Settings → Billing & licensing → Budgets and alerts. La ubicación puede aparecer como Billing según la cuenta. Revisar el consumo actual antes de crear el presupuesto.

Si hay método de pago, configurar un presupuesto de Actions de **0 USD de gasto adicional**, si el formulario permite ese importe, y activar **Stop usage when budget limit is reached**. Una alerta sin esa opción no bloquea cobros. Si la cuenta no permite bloquear a cero, mantener desactivados los despliegues por push hasta confirmar en Billing cómo impedir consumo facturable. No cambiar la privacidad del repositorio para conseguir cuota.

Sin método de pago válido, GitHub documenta que el consumo se bloquea al agotar la cuota incluida. Los ejecutores estándar de repositorios públicos tienen cómputo gratuito; los privados consumen la cuota incluida. No se usan ejecutores grandes, cachés ni almacenamiento de artefactos en este flujo. Eso reduce consumo, pero no convierte una cuenta privada en ilimitada. Un presupuesto nuevo no incluye gasto anterior a su creación. [Facturación de Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [presupuestos](https://docs.github.com/en/billing/how-tos/set-up-budgets), [primer ciclo de un presupuesto](https://docs.github.com/en/billing/concepts/budgets-and-alerts).

## 5. Subir los archivos del proyecto a GitHub

1. En Visual Studio → Git Changes, revisa los cambios preparados, incluidos los archivos de hosting que aún no estén en el repositorio.
2. Deben incluirse `.github/workflows/monster-deploy.yml`, los scripts referenciados por el flujo, las plantillas `deploy/monster`, la configuración de build y el soporte Evaluation de la API.
3. No incluir `.data`, `.env`, User Secrets, archivos `buzzup.*.settings.json`/`buzzup.services.json`, perfiles de publicación ni respaldos. El repositorio ya los ignora.
4. Crea un commit, por ejemplo: `ci: automatizar despliegues de BuzzUp en MonsterASP.NET`.
5. Haz **Push** a `main`.

Con `MONSTER_AUTO_DEPLOY=false`, el push puede ejecutar validaciones, pero no publica en Monster. No se ha creado ningún commit o push automáticamente desde esta preparación.

## 6. Primera publicación desde Actions

1. En el repositorio abre **Actions**.
2. Selecciona **BuzzUp - Desplegar en Monster**.
3. Si GitHub pide habilitar Actions, hazlo para este repositorio.
4. Pulsa **Run workflow**. Selecciona la rama `main`.
5. En componente elige `ambos` y pulsa el botón verde **Run workflow**.
6. Abre la ejecución. Deben terminar correctamente Detectar componentes, las validaciones y Compilar y publicar.
7. Al terminar, abre la web y `/health/ready` de la API. Comprueba además login, búsqueda GIF, una notificación entre dos sesiones y los medios existentes. Los controles de salud automáticos no acreditan por sí solos esos recorridos.

Si falla, abre el paso rojo. No pegues los secretos; comparte solo el nombre del paso y el mensaje sin credenciales. Se mantiene una sola publicación simultánea y los nuevos pushes no cancelan una subida en curso.

## 7. Activar cada push

Después de una publicación manual correcta y de comprobar Billing, cambia `MONSTER_AUTO_DEPLOY` a `true` en GitHub Variables. Desde ese momento, un push a `main` detecta qué componente cambió y publica solo lo necesario. Cambios solo de documentación no despliegan. Puedes seguir utilizando Run workflow con `api`, `web` o `ambos`.

Para pausar las publicaciones automáticas, vuelve a `false`. No se publica desde otras ramas, pull requests ni código de forks. El workflow usa `contents: read`, no conserva la credencial del checkout y fija las acciones oficiales por SHA.

## Funcionamiento técnico y recuperación

Las pruebas backend corren con PostgreSQL 18 efímero y FFmpeg para muestras sintéticas en Ubuntu. No reciben claves de los proveedores ni acceso al PostgreSQL alojado. Las salidas definitivas de API y web se compilan en Windows para conservar el runtime x86 y los módulos nativos compatibles. Los dos builds terminan antes de comenzar una subida cuando se seleccionan ambos.

`build-monster-ci.mjs` no usa el generador privado ni lee User Secrets. Inspecciona los archivos públicos y bloquea ajustes privados. WebDeploy se carga con Windows PowerShell 5.1 y su API administrada: las contraseñas no se interpolan en órdenes de shell ni se imprimen. Si falta WebDeploy en el ejecutor, se descarga el MSI oficial de Microsoft, se comprueba su SHA256 y su firma y se instala solo en ese ejecutor efímero.

La sincronización se limita a `wwwroot` del sitio esperado, conserva archivos del destino no presentes en el build y controla el mantenimiento en fases explícitas: sube únicamente `app_offline.htm`, espera 10 segundos para el apagado y después sincroniza el código. Si aparece `ERROR_FILE_IN_USE`, mantiene el marcador y reintenta hasta ocho intentos con 10 segundos entre ellos. Los demás errores se propagan sin ese reintento. No detiene el Application Pool. Se actualiza `web.config` con la revisión para que IIS recicle el proceso anterior. Se conservan `private/keys`, `private/media`, `private/tools` y los tres JSON privados. La subida de un sitio no es atómica con la del otro: si API termina y web falla, no se promete rollback conjunto. Tampoco se borran automáticamente los chunks antiguos; su limpieza futura debe respetar clientes abiertos.

Después de subir se reintenta readiness de API o la página BuzzUp de la web. Una respuesta correcta no comprueba la revisión de todos los recursos ni la entrega SMTP. La retirada de `app_offline.htm` se intenta en `finally`, incluso si falla la copia. Se limita a ese archivo y tolera que ya no exista. Los pasos de recuperación `always()` del workflow vuelven a intentarlo cuando una publicación falla o se cancela. Una terminación forzada del ejecutor, un fallo de red o un límite del proveedor pueden impedir ambos intentos; si queda `app_offline.htm`, retirarlo del `wwwroot` afectado desde Monster → Files y revisar Logs. Quitar mantenimiento no equivale a restaurar los binarios anteriores tras una copia parcial. Para volver a código anterior, crear un revert en `main` y desplegarlo; no hacer rollback de la base a ciegas.

Las modificaciones de esquema quedan fuera de la automatización inicial. No se incluyen dumps ni se aplican migraciones de negocio automáticamente; el guard de versión evita publicar API con una versión declarada distinta. Los cambios de credenciales de servicios siguen el procedimiento del archivo privado y requieren reiniciar la API.

Este flujo automatiza la publicación; no amplía las capacidades o condiciones del plan Free. La guía del proveedor indica restricciones para procesos como FFmpeg en Free, que afectan al procesamiento multimedia y deben resolverse con un alojamiento compatible. No se eluden esas restricciones. [Tecnologías admitidas](https://help.monsterasp.net/getting-started/first-steps/supported-technologies).

## Validación de esta preparación

Verificados localmente: build Release x86 de API, build standalone de Next con TypeScript, lint, catálogos de ocho idiomas, regla de diálogos, pruebas del exportador y selector/esquema, validación actionlint del YAML, prueba de bloqueo real Windows con reintento y recuperación, vista previa sin cambios, errores no transitorios, agotamiento de intentos y fallo de limpieza; arranque real de la salida web con CSS y ajustes en inglés 200/ruta privada 404 y sincronización WebDeploy entre carpetas sintéticas (incluida vista previa sin escritura y conservación de archivos existentes). Pendientes: configuración de secretos/variables por el propietario y primera ejecución de GitHub con sincronización real en Monster. No se ejecutó un despliegue remoto ni se cambiaron datos alojados al preparar el flujo.

## Corregir ERROR_FILE_IN_USE en una ejecución

El primer flujo remoto falló con `ERROR_FILE_IN_USE`: un proceso mantenía abierto un archivo durante su reemplazo. Ese código no demuestra que la contraseña de WebDeploy sea incorrecta. La prueba inicial con carpetas desbloqueadas no cubría el tiempo de apagado de IIS. La corrección agrega mantenimiento previo, espera y reintentos acotados; aún requiere una nueva comprobación en Monster. No se ha identificado el nombre del archivo bloqueado en el mensaje compartido.

1. Si la API o la web siguen en mantenimiento tras el fallo, revisar únicamente el sitio afectado. Retirar `/wwwroot/app_offline.htm` desde Files si quedó allí. No borrar binarios ni carpetas privadas.
2. Hacer commit y push de la corrección a `main`.
3. En Actions → BuzzUp - Desplegar en Monster, usar **Run workflow** con `main` y el componente correspondiente. No usar Re-run jobs de la ejecución antigua: usa el código de aquel commit y no incorpora la corrección.
4. Debe aparecer el paso de verificación de mantenimiento y mensajes de espera/reintento antes de la copia. Si el bloqueo persiste tras el límite, revisar Process/Logs y reiniciar el sitio desde el panel antes de volver a ejecutar. No detener el Application Pool desde un script sin garantizar la recuperación.
5. Un error en el paso de recuperación requiere revisar la retirada del marcador en el panel. La base y los servicios privados no requieren cambios para esta corrección.

Las regresiones se ejecutan en Windows PowerShell con `scripts/test-monster-webdeploy.ps1` antes de publicar. Usan carpetas sintéticas bajo `.data`, un bloqueo Windows real y un reloj inyectado para no añadir esperas a las pruebas; no requieren credenciales ni contactan con Monster.
