# BuzzUp seguridad y validación

Objetivos propuestos de ingeniería; la implementación debe producir evidencia. Las revisiones por territorio y proveedores permanecen en el registro de decisiones.

## Modelo de amenazas

| Superficie | Abuso | Control y prueba |
| --- | --- | --- |
| Registro/acceso | Enumeración, bots y credential stuffing | Respuestas uniformes, límites por cuenta/red, señales y desafíos proporcionales |
| Perfil privado | Consultar IDs o campos ocultos | DTO de proyección y pruebas entre usuarios; no enviar el dato con `hidden=true` |
| Acceso adulto | Copiar URL, cambiar preferencia o falsificar resultado | Política en servidor/distribución, firma de proveedor y revocación |
| Archivos | MIME falso, imágenes gigantes, fallo de conversor | Allowlist, detección real, límites, sandbox y derivados |
| Enlaces | SSRF y redirección a redes internas | Bloquear redes privadas/metadata, validar cada salto y limitar bytes/tiempo |
| Comentarios | XSS, menciones masivas y spam | Escape, sanitización de formatos permitidos, cuotas y resolución de IDs |
| Chat | Escuchar conversación ajena o reenviar identidad | Membresía por operación/evento y claves idempotentes |
| Suscripción | Activación falsa desde frontend | Webhook firmado, conciliación y derechos calculados en servidor |
| Moderación | Abuso interno o acceso libre a evidencia | MFA, roles, propósito, auditoría y revisiones de acceso |
| IA de desarrollo | Prompt injection en contenido o fixtures | Datos externos no autorizan comandos, secretos ni cambios de instrucciones |

## Autenticación y sesiones

Propuesta: mínimo 15 caracteres de contraseña cuando es el único factor, máximo 128, permitir pegar/gestores y comprobar contraseñas comunes/comprometidas sin enviar el secreto a terceros. Evitar composición arbitraria y renovación periódica sin indicio de compromiso. Estas decisiones toman como referencia NIST, que exige 15 para su esquema de factor único y recomienda admitir al menos 64 como máximo; no se afirma que el conjunto de BuzzUp tenga certificación NIST. [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html).

Usar hasher y formatos versionados del framework, con parámetros revisados; no inventar criptografía. No normalizar o recortar contraseñas de manera inconsistente entre registro/login. Contemplar Unicode de forma uniforme. Tokens de recuperación de un uso y expiración propuesta de 30 minutos; confirmación de correo 24 horas, ajustable tras revisar abuso.

Cookies Secure, HttpOnly y SameSite según topología; anti-CSRF en mutaciones y origen validado. Sesiones propuestas: expiración inactiva de 7 días y máxima de 30, sujetas a riesgo; operaciones de identidad, pago y acceso operativo exigen reautenticación reciente. Un refresh no mantiene viva eternamente una sesión revocada. MFA obligatorio para operación; recuperación de MFA protegida y auditable.

## Límites antiabuso iniciales

Valores propuestos para entorno de prueba, no SLA ni límites comerciales definitivos. Aplicar por identidad más señales de red, no solo IP compartida. Responder 429 con Retry-After y sin bloquear indefinidamente a una víctima por intentos de otro.

| Acción | Punto de partida | Ajuste requerido |
| --- | --- | --- |
| Login fallido | 5 intentos en 15 min antes de desafío/espera progresiva | Defender abuso distribuido y evitar lockout permanente |
| Reenviar verificación/recuperación | 3 por hora por cuenta/contexto | Respuesta exterior uniforme |
| Publicar | 10/min y 100/día por cuenta inicialmente | Reputación y cuota de medios separadas |
| Comentar | 30/min, con control de repetición | No penalizar conversaciones legítimas sin medir |
| Seguir/solicitar | 60/h inicialmente | Límites más bajos para cuentas nuevas según evidencia |
| Mensajes a no contactos | 5 solicitudes/día inicialmente | Sin adjuntos hasta aceptación |
| Búsqueda | 60/min por cuenta/contexto | Cursor y tamaño máximo |
| Cargas | 3 procesos activos por cuenta | Cuota diaria y coste por bytes/minutos |

Un plan de pago puede ampliar cuotas útiles pero nunca elimina controles contra abuso, edad o permisos. Los límites se versionan y observan; no hardcodearlos en cada componente.

## Archivos y secretos

OWASP recomienda validar tipos reales, no confiar en Content-Type, limitar tamaño, renombrar en servidor y aislar almacenamiento/procesamiento. BuzzUp aplica además ownership, cuarentena, derivados y acceso según clasificación. [OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

Rechazar ejecutables, SVG no saneado y contenedores no admitidos en beta; decodificar y recodificar imágenes con librería actualizada y recursos limitados. Quitar geolocalización y metadatos innecesarios. Procesadores sin acceso a red interna, credenciales amplias o filesystem compartido. Archivos HTML/JS no se sirven en el origen autenticado.

Secretos por entorno en gestor/configuración protegida, nunca en repositorio, cliente, artefactos de prueba o screenshots. Rotación y revocación documentadas. Logs de SignalR pueden contener tokens si se pasan por query string: filtrarlos también en proxy y herramientas de observabilidad. [Seguridad SignalR](https://learn.microsoft.com/en-us/aspnet/core/signalr/security).

## Estrategia de pruebas

Dominio: invariantes y transiciones. Aplicación: casos con puertos fake y fallos. Integración: PostgreSQL real, migraciones, unicidad, concurrencia, outbox y proveedor sandbox. Contratos: OpenAPI/cliente TS y códigos de error. Navegador: recorridos reales con usuarios separados. Arquitectura: referencias de dominio, módulos y dependencias. Visual/accesibilidad: revisión de estados, no solo snapshots aprobados automáticamente.

No usar EF InMemory o SQLite como prueba de comportamiento específico de PostgreSQL. No simular todo el checkout en una E2E y presentarlo como pago real. Una prueba de existencia de botón no demuestra que el flujo funcione.

## Matriz de aceptación crítica

| ID | Caso | Resultado exigido |
| --- | --- | --- |
| T01 | Usuario A consulta identidad privada de B | Sin datos ni metadatos de esos campos |
| T02 | B oculta nombre ya visible | Proyecciones propias actualizadas; búsqueda/avisos no lo vuelven a revelar |
| T03 | Cuenta privada cambia audiencia | Sin ampliación implícita de posts anteriores |
| T04 | Bloqueo con chat/post abiertos | Nuevas acciones y entrega se revocan; no restaurar al desbloquear |
| T05 | Feed C3 con toggle activo, garantía expirada | No recibe contenido ni URLs protegidas |
| T06 | URL C3 en otra sesión o mercado | Denegación efectiva también en distribución |
| T07 | Revisión aprueba versión vieja tras editar | No publica la revisión nueva pendiente |
| T08 | Publicar dos veces con misma clave | Un post y una secuencia de eventos efectiva |
| T09 | Repetir webhook/recibirlo fuera de orden | Suscripción coherente; no duplicar derechos/cobro |
| T10 | Dos propietarios crean último club permitido | Restricción atómica; no superar cuota por carrera |
| T11 | Plan vence con un club activo | Club y contenido conservados según degradación |
| T12 | Se interrumpe worker después de enviar email | Reintento sin duplicados incontrolados; resultado conciliable |
| T13 | Traducción ES/EN y contenido largo | Sin claves, truncamientos irrecuperables ni datos de locale incorrectos |
| T14 | Teclado, zoom y reduced motion | Tarea completa, foco visible y contexto restaurado |
| T15 | Restaurar backup antiguo | Supresiones/revocaciones reaplicadas antes de servir |
| T16 | Moderador consulta caso fuera de su ámbito | Denegación y registro del intento |
| T17 | Proveedor de edad/medios caído | Fallo seguro, progreso recuperable y sin aprobación por timeout |
| T18 | Cuenta cambia su nombre/fecha verificados | Edición permitida; garantías dependientes revisadas |

## Evidencia de salida

Por requisito: decisión de producto, prueba/recorrido, datos usados, entorno, resultado y limitaciones. Capturas con muestras no explícitas y cuentas de prueba. Nunca usar material íntimo real como fixture ni adjuntar evidencia restringida a una PR. En CI usar datos sintéticos y respuestas de proveedor de prueba, claramente identificadas.

Build, lint y typecheck de web; build y pruebas backend; contrato; migraciones y pruebas de permisos forman gates apropiados al cambio. No ejecutar toda la batería en un cambio de texto sin riesgo. Fallos existentes se documentan y no se silencian para obtener un check verde. Revisiones de seguridad y operación preceden al lanzamiento de capacidades sensibles.
