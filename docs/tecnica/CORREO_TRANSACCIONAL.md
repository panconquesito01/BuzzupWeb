# Correo transaccional de BuzzUp

Proveedor provisional solicitado: Brevo SMTP. El código integra registro, confirmación, reenvío y recuperación de contraseña; la aceptación SMTP depende de credenciales activas y remitente autorizado. Activar SMTP no habilita por sí solo el despliegue público.

## Configuración

En Development, Visual Studio → BuzzUp.Api → Administrar secretos de usuario. UserSecretsId: `BuzzUp.Api-local-development`. Usar estas claves sin guardar contraseñas en archivos versionados:

| Clave | Configuración |
| --- | --- |
| Email:Provider | Smtp; Local para pruebas sin envío real |
| Email:Smtp:Host | smtp-relay.brevo.com |
| Email:Smtp:Port | 587 |
| Email:Smtp:Username | Login SMTP facilitado por Brevo |
| Email:Smtp:Password | Clave SMTP, diferente de una API key |
| Email:Smtp:FromAddress | Remitente verificado/autorizado en Brevo |
| Email:Smtp:FromName | BuzzUp |
| Web:Origin | Origen absoluto utilizado en los enlaces; localhost solo para el mismo equipo |

User Secrets es un almacén local de desarrollo, no un gestor de secretos de producción cifrado. No listar el almacén en logs ni copiarlo al frontend. Reiniciar la API después de cambiarlo. Otros equipos deben configurar sus propias credenciales.

MailKit 5.0.0 usa STARTTLS obligatorio y validación de certificados del sistema, sin ProtocolLogger. La operación SMTP tiene un plazo de 15 segundos. No hay fallback silencioso a Local cuando falla SMTP. Los correos incluyen texto y HTML en ocho idiomas y un enlace de 24 horas. El proveedor no garantiza llegada a la bandeja de entrada.

## Transacción y recuperación

Registro guarda Identity, perfil y un evento `identity.email-confirmation.v1` en la misma transacción. Devuelve 202 con `verificationRequired` y `emailDelivery`; no espera a la red SMTP ni anuncia entrega confirmada. Conflictos de usuario público usan `username_unavailable`; otros conflictos de registro mantienen un mensaje genérico con acceso y reenvío, sin confirmar si un correo privado existe. Las restricciones únicas de PostgreSQL resuelven carreras.

POST `/api/v1/auth/resend-confirmation` acepta email y locale, exige CSRF y usa el límite de auth. Devuelve el mismo 202 para direcciones inexistentes, confirmadas o pendientes. Solo encola para cuentas sin confirmar; un bloqueo de la cuenta serializa el cooldown de un minuto. No cambia contraseña, identidad ni estado de confirmación.

El worker también procesa `identity.password-reset.v1`: solo envía recuperación para cuentas confirmadas, con payload y token de una hora. Los eventos anteriores de confirmación siguen siendo compatibles porque AccountEmailAction por defecto es ConfirmEmail.

El worker alojado abre scopes y procesa hasta diez entradas por ciclo de tres segundos. Usa `FOR UPDATE SKIP LOCKED`, seis intentos y esperas exponenciales de 30 segundos hasta 30 minutos. Después de seis intentos se requiere corregir el proveedor y solicitar reenvío. Conserva la cuenta aunque falle el envío. Solo consume confirmación y recuperación de identidad, no eventos sociales. La migración aditiva no elimina filas.

La entrega es al menos una vez: si el proveedor acepta y el proceso cae antes del commit, puede repetirse un correo. No se promete exactamente una vez. Se eliminan destinatario y token del payload al completar o caducar (24 horas para confirmación, una hora para recuperación), también cuando se agotaron los intentos. Los logs registran ID de evento, intento y tipo de error, nunca el token, clave o descripción SMTP con destinatarios.

Local está restringido a Development/Testing. Escribe en Development:MailOutbox después del commit y conserva el formato de la bandeja anterior. Las pruebas fuerzan Local y simulan fallos del transporte, sin enviar a cuentas reales.

## Diagnóstico

Un 202 confirma que se aceptó la solicitud, no que llegó el correo. Revisar Attempts/AvailableAt/CompletedAt en Outbox sin exportar Payload. El código 525 identifica una IP de salida no autorizada; debe autorizarse la IP del servidor API/worker en Brevo → Configuración → Seguridad → IP autorizadas. No se autorizan las IP de los usuarios de la web, porque sus navegadores no conectan con SMTP ni reciben credenciales. En desarrollo, el servidor es el equipo local; en despliegue, autorizar las direcciones de salida/NAT de los servidores que envían. Un cambio de red o IP dinámica puede requerir actualizar esa autorización. El código 535 exige revisar login y clave activos; un rechazo de remitente exige verificar FromAddress en el proveedor. No desactivar TLS ni modificar certificados para resolver un fallo de credenciales.

Una verificación real realizada el 8 de diciembre de 2026 logró STARTTLS, pero Brevo rechazó la autenticación con código 525. No se entregó el mensaje de prueba. Una comprobación posterior confirmó que el rechazo menciona la IP. El diagnóstico inicial que apuntaba a cambiar la clave era incompleto: primero debe resolverse la autorización de la IP de salida. Tras autorizar la IP, una nueva comprobación logró conexión STARTTLS y autenticación SMTP correctas. Aún no se acredita la recepción del correo de confirmación; autenticación, aceptación SMTP y llegada a la bandeja son estados distintos.

Documentación oficial: [SMTP de Brevo](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP), [diagnóstico SMTP](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP), [MailKit](https://www.nuget.org/packages/MailKit/5.0.0).

## Organización del módulo

| Responsabilidad | Archivo |
| --- | --- |
| Contrato de entrega y mensaje independiente de SMTP | Application/Email/IVerificationEmailSender.cs |
| Configuración de correo | Infrastructure/Email/EmailOptions.cs |
| Registro y validación de dependencias | Infrastructure/Email/ConfirmationEmailServices.cs |
| Token, enlace y alta del evento en la transacción de cuenta | Infrastructure/Email/VerificationEmailQueue.cs |
| Selección, bloqueo, reintentos y cierre del evento | Infrastructure/Email/VerificationEmailDispatcher.cs |
| Ciclo de ejecución del worker | Infrastructure/Email/VerificationEmailWorker.cs |
| Transporte SMTP y límites de tiempo | Infrastructure/Email/SmtpVerificationEmailSender.cs |
| Bandeja local restringida a desarrollo/pruebas | Infrastructure/Email/LocalVerificationEmailSender.cs |
| Plantilla de texto y HTML en ocho idiomas | Infrastructure/Email/VerificationEmailTemplate.cs |
| Diagnóstico seguro de fallos, sin mensajes privados del proveedor | Infrastructure/Email/EmailDeliveryException.cs |

AccountService conserva las operaciones de cuenta y sus transacciones; delega la construcción y encolado de confirmaciones. El host compone el worker. Domain/Application no dependen de MailKit ni de la base de datos. Los logs distinguen IpNotAuthorized de InvalidCredentials sin conservar respuestas SMTP con datos sensibles.

## Presentación de correo y enlaces de cuenta

EmailContent carga y valida el recurso embebido BuzzUp.Email.Catalog.json desde content/email/catalog.json y VerificationEmailTemplate la composición de tablas, sin mezclarla con transporte ni casos de uso. El correo incluye alternativa de texto, preheader, acción, caducidad y aviso sobre solicitudes no reconocidas. El logo PNG se exportó del SVG existente, se incrusta como recurso de ensamblado y se entrega por CID; no depende de descargar imágenes desde localhost. El enlace y su variante de texto se codifican para HTML.

Las vistas previas locales usan destinatarios y enlaces sintéticos. Renderizar HTML en Chromium no equivale a acreditar compatibilidad en todos los clientes de correo; faltan comprobaciones reales en Outlook/Gmail y dispositivos.

## Recuperación de contraseña

IPasswordRecovery separa el contrato; PasswordRecoveryService implementa solicitud y cambio con Identity, y AccountActionLinks construye enlaces con Web:Origin fijo. PasswordResetTokenProvider tiene propósito distinto y caducidad de una hora. Solicitar recuperación no inicia sesión ni cambia la contraseña; la respuesta es genérica para direcciones desconocidas/no confirmadas y hay cooldown de un minuto por cuenta.

El cambio exige CSRF, token válido y contraseña de 15–128 caracteres. Bloquea la fila de cuenta dentro de una transacción antes de verificar el token para que dos resets concurrentes no puedan consumirlo. Identity rota el security stamp, se limpia el bloqueo y se invalidan sesiones anteriores. La validación del stamp está configurada en cada petición autenticada: tiene coste de lectura en base de datos y debe medirse antes de escalar, conservando la garantía de revocación. El frontend limpia su cuenta en caché y retira el token de la URL después del éxito.

No se modificó la contraseña real del propietario ni se enviaron recuperaciones desde las pruebas a direcciones reales. Para comprobar el recorrido se usaron cuentas sintéticas y el proveedor Local.

El resultado público de Reenviar confirmación explica que el correo solo se genera para cuentas pendientes. Ofrece Entrar y Recuperar contraseña sin consultar ni exponer el estado de una dirección privada en la respuesta HTTP. ConfirmationResult separa esta presentación del formulario de credenciales.

## Idioma de entrega y vistas previas locales

SupportedLocales admite es/en/pt/fr/de/ru/zh/ja. La cola conserva la preferencia solicitada para confirmación, reenvío y recuperación; subject, preheader, textos, acción, avisos y html lang se resuelven juntos. AccountActionLinks incluye lang en la URL sin modificar la validación de accountId/token. No se retraducen mensajes ya enviados ni se consulta un traductor en producción.

LocalVerificationEmailSender escribe destinatario sintético/de desarrollo, asunto, verificationUrl, locale, htmlBody y textBody utilizando la misma composición que SMTP. La bandeja contiene enlaces sensibles: permanece ignorada por Git y solo se habilita para desarrollo/pruebas. Las pruebas no envían correo real. Las traducciones son iniciales y requieren revisión lingüística.


## Activar Brevo en la API alojada en Monster

El paquete inicial se generó con `Email:Provider=Local`. Esto escribe en `/private/mail` y no contacta con SMTP. La configuración SMTP de User Secrets del equipo no se carga automáticamente en Evaluation. La ausencia de un correo no acredita un bloqueo de Brevo si el host continúa en Local.

La actualización unifica Brevo y GIPHY en `/private/buzzup.services.json`. Se genera desde User Secrets con `node scripts/prepare-monster-services.mjs`, copiando solo `Email` y `Gifs`, sin imprimir valores. El fragmento anterior `brevo-email.json` ya no es la fuente del empaquetado. No versionar, publicar, pegar en el chat ni subir los ajustes a `wwwroot`.

La primera instalación de este mecanismo requiere `node scripts/prepare-monster.mjs --api-only`, reemplazar la API compilada y subir el JSON a `/private`. Conservar el archivo principal, su conexión de PostgreSQL y las carpetas privadas existentes. Después solo hay que regenerar/subir el JSON y reiniciar la API. El archivo se lee al arrancar. Ver [actualización de servicios](DESPLIEGUE_MONSTER.md#actualizar-los-servicios-configurados) para el procedimiento completo.

El generador completo incorpora el mismo JSON al paquete privado y rechaza ajustes SMTP/GIPHY incompletos, sin fallback silencioso a Local. El archivo de servicios prevalece sobre el principal; variables de entorno y argumentos conservan mayor prioridad. El JSON solo admite Email y Gifs. El paquete público API y el paquete web no incorporan la contraseña SMTP; la clave Web GIPHY se entrega al navegador para las búsquedas directas existentes.

Después de cambiar de Local a Smtp hay que solicitar de nuevo el mensaje: los mensajes ya completados en la bandeja local no se reenvían automáticamente por SMTP. Las dos cuentas personales migradas ya estaban confirmadas; pedir Reenviar confirmación para ellas no genera un mensaje. Recuperar contraseña es el flujo adecuado para comprobar entrega en una cuenta confirmada. La interfaz mantiene respuestas condicionales para no revelar estados de otras cuentas.

Una IP autorizada para el equipo local no autoriza al servidor de Monster. Si el diagnóstico seguro indica IpNotAuthorized o Brevo registra 525, autorizar únicamente la IP de salida del intento SMTP del servidor reconocido en Brevo → Configuración → Seguridad → IP autorizadas. Puede diferir de la IP pública del sitio por NAT; no se autorizan IP de visitantes ni se desactiva la protección. Si aparece InvalidCredentials/535, revisar el login y la clave SMTP vigentes; SenderRejected exige comprobar el remitente verificado. Una aceptación SMTP no demuestra recepción en la bandeja: revisar los registros transaccionales de Brevo y el resultado del destinatario.
