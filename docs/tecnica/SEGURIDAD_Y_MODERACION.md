# Seguridad, límites y moderación

Estado: implementado y probado en local. No está desplegado.

## Estado de la cuenta y sesiones

- `AccountSignInManager` exige una cuenta `active` en contraseña, segundo factor, passkey y cada petición autenticada.
- `Visibility` es el único filtro de lectura: oculta cuentas suspendidas, pendientes de eliminación o sin confirmar, contenido retirado por moderación y cuentas bloqueadas entre sí.
- Cada sesión tiene una fila en `AccountSessions`. Cerrar sesión la borra, así que una copia de la cookie deja de servir. Máximo: 30 días.
- Un código del autenticador solo permite entrar una vez.

Al desplegar esta versión, las sesiones abiertas se cierran una vez, porque no tienen fila.

## Registro y acceso

- El enlace del correo lleva el código después de `#`, que no llega al servidor.
- Confirmar pide la contraseña del registro o crear una nueva. Así, quien registró un correo ajeno no conserva acceso.
- Registrarse con un correo existente responde igual que un alta nueva y avisa a su dueño.
- Tras 10 contraseñas erróneas en 15 minutos se frena ese origen, no la cuenta. La cookie `buzzup.device` distingue un navegador que ya entró.
- `Email:DailyLimit` (250) limita los correos diarios. Al 80 % se pausan los registros. Máximo por persona: 3 por hora.

No hay desafío contra bots. Cloudflare Turnstile está pendiente de una cuenta del propietario.

## Límites

| Acción | Límite |
| --- | --- |
| Acceso y recuperación | 20/min |
| Registro | 5/h |
| Publicar o editar | 10/min y 100 publicaciones/día |
| Comentar | 30/min |
| Seguir | 60/h |
| Me gusta, guardar y republicar | 60/min |
| Buscar | 60/min |
| Lectura general | 300/min |
| Otras escrituras | 60/min |
| Denunciar | 20/h |
| Archivos | 12/min, 30/día, 300 MB/día y 1 GB por cuenta |

Se cuentan por cuenta o, sin sesión, por dirección. Están en `RateLimits.cs`; las cuotas diarias usan la sección `Usage`. Los contadores por minuto viven en memoria y se reinician con la API; las cuotas diarias se calculan desde PostgreSQL.

### Dirección del visitante

La web reenvía las peticiones, por lo que la API vería siempre la misma dirección. Para distinguir visitantes:

1. Generar una clave aleatoria de 32 caracteres o más.
2. API: `Security:ProxyKey` en `/private/buzzup.settings.json`.
3. Web: el mismo valor en `API_PROXY_KEY`, dentro de `/private/buzzup-web.settings.json`.
4. Web: `CLIENT_IP_HEADER` con la cabecera que el proveedor escriba de forma fiable. **Está sin verificar en Monster.**

Sin estos valores, los visitantes sin sesión comparten un límite 20 veces mayor. La API ignora la cabecera si falta la clave.

## Archivos

Una conversión a la vez (`Media:MaxConcurrentConversions`), 8 cargas en curso y 2 por cuenta. El tipo se fija por la firma del archivo y la duración se mide sobre el resultado. Se rechazan cargas con menos de 512 MB libres o con 3 GB ocupados en total (`Usage:StorageBytes`).

## Limpieza automática

`MaintenanceService` se ejecuta cada hora:

| Dato | Plazo |
| --- | --- |
| Cuenta sin confirmar | 7 días |
| Archivo subido y no publicado | 24 horas |
| Contenido retirado, sin denuncia abierta | 30 días |
| Cuenta pendiente de eliminación | 14 días |

Al eliminar una cuenta queda una fila vacía para no romper conversaciones ajenas. Se conservan los comprobantes de acuerdos aceptados.

## Moderación

La página es `/moderation`. Exige rol `moderator` o `admin` y verificación en dos pasos. El rol se asigna en la base de datos:

```sql
UPDATE "AspNetUsers" SET "Role" = 'moderator' WHERE "UserName" = 'nombre_de_usuario';
```

Permite ocultar o volver a mostrar contenido, suspender o reactivar cuentas, descartar denuncias y pausar registros, cargas o publicaciones. Cada decisión guarda motivo, persona y fecha. Nadie puede suspenderse a sí mismo ni a otro moderador.

**Contenido ilegal:** ocultarlo, suspender la cuenta y no descargar ni reenviar el archivo. El contenido oculto por moderación se conserva en el servidor, salvo que su autor lo retire o elimine su cuenta. La conservación de evidencia y el aviso a las autoridades requieren asesoría legal.

No hay notificación automática al autor, apelaciones ni cobertura horaria definida.

## Cabeceras

`proxy.ts` genera una CSP con un nonce por petición y solo permite GIPHY como origen externo. HSTS y Permissions-Policy salen de `next.config.ts`. La API pone su propia CSP restrictiva.

## Migración

`SecurityAndModeration` es aditiva. La API la aplica sola al arrancar en Monster; haz antes una copia de seguridad. Detalle: [despliegue automático](DESPLIEGUE_AUTOMATICO.md#3-actualización-automática-de-postgresql). API y web deben publicarse juntas, porque confirmar el correo ahora requiere contraseña.

## Pruebas

```powershell
dotnet test
```

### Pruebas de navegador

`tests/browser/safety.spec.ts` necesita un entorno aislado: API en `Testing` con una base `buzzup_browser_*` y la web compilada. Se activa con `BUZZUP_BROWSER_URL`, `BUZZUP_BROWSER_MAIL` y `BUZZUP_BROWSER_DB`; sin ellas se omite.

`tests/browser/social.spec.ts` es anterior: espera publicaciones de muestra que ya no existen y debe actualizarse.

## Pendiente

Alojamiento apto, Turnstile, cifrado de las claves de sesión, alertas operativas, prueba de carga y búsqueda indexada.
