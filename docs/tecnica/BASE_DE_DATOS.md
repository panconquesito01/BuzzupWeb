# Consultar la base local de BuzzUp

Motor actual: PostgreSQL 17. Base `buzzup`, esquema `public`. Conexión comprobada el 8 de diciembre de 2026; existen 15 tablas, incluidas las de Identity y las migraciones.

## Conexión visual con pgAdmin

Instalar [pgAdmin 4 para Windows](https://www.pgadmin.org/download/pgadmin-4-windows/) si no está disponible. Abrirlo y registrar un servidor mediante Servers → Register → Server.

En General, usar el nombre **BuzzUp local**. En Connection:

| Campo | Valor local |
| --- | --- |
| Host name/address | `127.0.0.1` |
| Port | `54329` |
| Maintenance database | `buzzup` |
| Username | `buzzup` |
| Password | `buzzup_local_only` |

Son los datos locales de desarrollo de `src/BuzzUp.Api/appsettings.Development.json`. Al guardar, desplegar BuzzUp local → Databases → buzzup → Schemas → public → Tables. Clic derecho en una tabla → View/Edit Data → First 100 Rows para consultarla.

Referencia: [registrar una conexión](https://www.pgadmin.org/docs/pgadmin4/latest/server_dialog.html) y [consultar filas](https://www.pgadmin.org/docs/pgadmin4/latest/editgrid.html).

## Tablas de la aplicación

| Tabla | Contenido |
| --- | --- |
| `AspNetUsers` | Cuentas, correo, estado de confirmación y autenticación Identity. |
| `Profiles` | Username, datos de perfil y preferencias de visibilidad. |
| `Posts` | Publicaciones, audiencia, categoría y retirada. |
| `Replies` | Respuestas a publicaciones. |
| `Likes` | Likes de cada cuenta. |
| `Saves` | Publicaciones guardadas. |
| `Follows` | Relaciones de seguimiento. |
| `Outbox` | Eventos persistidos; el consumidor todavía no está implementado. |
| `__EFMigrationsHistory` | Migraciones aplicadas por EF Core. |

Las restantes tablas AspNet* corresponden a roles, claims, logins y tokens de Identity. Los nombres PascalCase requieren comillas dobles en SQL PostgreSQL.

## Consultas desde Query Tool

```sql
SELECT "Id", "Username", "Bio"
FROM public."Profiles"
ORDER BY "Username"
LIMIT 100;

SELECT "Id", "Body", "Topic", "Audience", "CreatedAt", "Withdrawn"
FROM public."Posts"
ORDER BY "CreatedAt" DESC
LIMIT 100;
```

## Consultar sin instalar una interfaz

Desde PowerShell, en la raíz del proyecto:

```powershell
& '.data/tools/pgsql/bin/psql.exe' -h 127.0.0.1 -p 54329 -U buzzup -d buzzup
```

Introducir la contraseña cuando se solicite. `\dt` lista tablas, `\d "Posts"` muestra columnas y `\q` sale. El cliente portable está disponible en esta máquina; una copia nueva del repositorio requiere su propio cliente o pgAdmin.

Si no conecta, comprobar `scripts/local-db.ps1 -Action status` e iniciar la instancia con `-Action start` cuando esté detenida. La base puede permanecer activa aunque la web y la API estén detenidas. Las instrucciones de arranque están en el [README](../../README.md).

## Cola de confirmación

La migración `VerificationEmailDelivery` añade `SubjectId`, `Attempts`, `AvailableAt` y `CompletedAt` a Outbox, con índices de entrega y cooldown. Los eventos `identity.email-confirmation.v1` guardan destinatario y enlace solo mientras están pendientes. El payload se vacía al completar o caducar; no consultar ni exportar enlaces reales. El worker todavía no procesa los eventos `PostPublished.v1`.

Consulta de diagnóstico sin destinatarios ni tokens:

```sql
SELECT "Id", "Attempts", "CreatedAt", "AvailableAt", "CompletedAt"
FROM "Outbox"
WHERE "Type" = 'identity.email-confirmation.v1'
ORDER BY "CreatedAt" DESC;
```

## Conexión rechazada en 127.0.0.1:54329

El 15 de diciembre de 2026 se encontró detenida la instancia portable del proyecto. Se inició con `powershell -NoProfile -File scripts/local-db.ps1 -Action start`; pg_isready confirmó conexiones y una consulta autenticada `SELECT 1` en buzzup terminó correctamente. No se cambiaron puertos, contraseñas ni datos para resolver el incidente.

Un servicio PostgreSQL instalado en Windows puede estar activo en otro puerto y coexistir con esta instancia. Para el perfil local que apunta a 54329 debe estar iniciada la instancia de BuzzUp antes de F5. Comprobar primero `-Action status`, iniciar con `-Action start` si está detenida y volver a ejecutar la API. Si se usa otra instalación, configurar conscientemente su conexión y migraciones; no sobrescribir la conexión solo por encontrar otro servicio.


## Limpieza de cuentas ficticias

El arranque de la API aplica migraciones en Development cuando se configura `Development:InitializeDatabase`, pero ya no crea cuentas ni publicaciones de muestra. Se retiró `DevelopmentSeed`; una base vacía permanece vacía hasta registrar usuarios. Los recorridos automatizados deben usar bases aisladas, nunca la base personal `buzzup`.

La herramienta `scripts/cleanup-development-fixtures.ps1` se limita a conexiones locales. Sin `-Apply` simula la eliminación dentro de una transacción que termina en `ROLLBACK`:

```powershell
./scripts/cleanup-development-fixtures.ps1
```

Usa los clientes portables de `.data/tools/pgsql/bin` o permite indicar `-PostgresBin`. La autenticación debe estar disponible mediante `PGPASSFILE`/pgpass o una variable `PGPASSWORD` temporal; la herramienta no escribe ni imprime contraseñas. No añadir credenciales reales al script o al historial. Si la contraseña no está disponible, el cliente falla sin solicitarla indefinidamente.

La selección combina el correo generado exacto `username@example.invalid`, username y nombres de los fixtures conocidos: cuatro cuentas antiguas sin contraseña y las firmas de pruebas `browsermx…`/HiddenBrowser Person, `mailmx…`/EmailBrowser Fixture y `review…`/Revisión Sintética. Una cuenta sin verificar, sin actividad, un prefijo parecido o un dominio reservado por sí solos no autorizan eliminarla. Una cuenta que no coincida queda pendiente de revisión.

Para aplicar, revisar primero la selección y proporcionar el número esperado mediante `-ExpectedAccounts`. `-Apply` crea antes un respaldo PostgreSQL en formato custom y verifica que `pg_restore --list` pueda leerlo. El SQL bloquea escrituras de las tablas implicadas durante la operación y vuelve a comprobar la cantidad esperada; elimina relaciones, notificaciones y eventos vinculados antes de las cuentas. Identity elimina en cascada únicamente las credenciales y asociaciones de esas cuentas. Compara completas las filas conservadas de cuentas, perfiles, publicaciones y comentarios antes del `COMMIT`. Cualquier error revierte la transacción. Repetir una limpieza sin candidatos no elimina más datos.

Si un comentario conservado responde a uno ficticio o una cuenta seleccionada posee medios subidos, la herramienta se detiene para revisar hilos/almacenamiento; no deja respuestas huérfanas ni borra archivos a ciegas. No se desactivan restricciones ni triggers.

Los respaldos quedan en `.data/maintenance/<identificador>/buzzup.dump`, ignorados por Git. Contienen datos y credenciales de cuenta: mantenerlos privados, no subirlos al alojamiento ni compartirlos. Para recuperar, restaurar primero en una base aislada y revisar los registros necesarios; no sobrescribir sin revisión una base que haya recibido cambios posteriores. Poder listar el respaldo no sustituye un ensayo completo de restauración.

Limpieza local ejecutada y verificada: se retiraron 17 cuentas ficticias, 20 publicaciones y 11 comentarios de prueba. Se conservaron `panconquesito` y `panconquesito01`, sus 14 publicaciones y 4 comentarios; no quedaron publicaciones `IsSample` ni respuestas huérfanas. Este resultado corresponde a la base local, no a MonsterASP.NET. Las pruebas `FixtureCleanupTests` comprueban simulación, aplicación, repetición, conservación de cuentas parecidas y rollback ante conversaciones que quedarían huérfanas.
