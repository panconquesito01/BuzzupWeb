# BuzzUp arquitectura hexagonal

## Decisiones técnicas propuestas

Next.js con React/TypeScript para web; ASP.NET Core .NET 10 LTS para API y worker; EF Core/PostgreSQL para persistencia; SignalR para tiempo real; almacenamiento de objetos y CDN con acceso por política. Versiones exactas se fijan al crear el código mediante SDK/lockfiles y dependencias compatibles verificadas.

Backend como monolito modular con despliegue independiente del worker. Una región inicial y recuperación documentada; visión global no requiere base activa-activa desde el primer commit. No comprometer una nube hasta evaluar presupuesto, región y aceptación contractual del contenido.

## Fronteras y dependencias

`Domain` contiene entidades, value objects, invariantes y eventos de dominio; no referencia ORM, ASP.NET, SDK, reloj global mutable ni red. `Application` contiene casos de uso, políticas y puertos. `Infrastructure` implementa persistencia y proveedores. `Presentation` traduce HTTP/webhooks/hubs a casos de uso, sin implementar reglas en endpoints. El host compone dependencias.

Las consultas optimizadas pueden usar puertos de lectura específicos sin construir un agregado completo. Las mutaciones pasan por invariantes y transacciones. No permitir IQueryable fuera de infraestructura ni serializar entidades EF como contrato público. La organización por módulo evita un servicio gigante de usuario/publicación que acabe poseyendo toda la aplicación.

```text
buzzup/
  apps/web/                       Rutas, features, primitivas y cliente API
  src/BuzzUp.Api/                  Host HTTP y composition root
  src/BuzzUp.Worker/               Outbox, medios, emails y proyecciones
  src/Modules/<Module>/
    Domain/
    Application/UseCases/
    Application/Ports/
    Infrastructure/
    Presentation/
  src/BuildingBlocks/              Tipos mínimos realmente compartidos
  tests/{Domain,Application,Integration,Architecture,E2E}/
  deploy/                         Infraestructura y configuración por entorno
  docs/adr/                       Decisiones técnicas confirmadas al implementar
```

La estructura es destino del código, no carpetas vacías que deban crearse durante la planificación. El proyecto actual contiene documentación y configuración para agentes.

## Propiedad por módulo

| Módulo | Dueño de | Puertos principales |
| --- | --- | --- |
| Identity | Cuenta, nombres privados, sesiones y garantías | IdentityStore, SessionStore, AgeAssurance, Clock |
| Profiles | Proyección pública y visibilidad por campo | ProfileRead, ProfileRepository |
| Relationships | Follow, solicitudes, bloqueos y silencios | RelationRepository, AccessRelations |
| Publishing | Posts, revisiones, polls y adjuntos referenciados | PostRepository, MediaCatalog, ContentEligibility |
| Communities | Club, membresía, roles y reglas | CommunityRepository, Entitlements |
| Interactions | Likes, respuestas, citas y guardados | InteractionRepository, ContentAccess |
| Discovery | Feed y proyecciones de búsqueda | CandidateSource, RankingPolicy, EligibilityFilter |
| Media | Cargas, derivados y entrega protegida | ObjectStore, MediaProcessor, MalwareCheck, MediaDelivery |
| Messaging | Conversaciones, miembros y secuencias | ConversationRepository, RealtimeDelivery |
| Notifications | Avisos y preferencias | NotificationStore, EmailSender, RealtimeDelivery |
| Trust | Clasificación, reportes, consentimientos y decisiones | ModerationStore, EvidenceVault, AgeAssurance |
| Billing | Plan, suscripción, derechos y eventos de pago | BillingGateway, SubscriptionRepository |

Las interfaces se ubican donde vive la necesidad. Un adaptador no se transforma en fuente de reglas de negocio. Revisión de contenido, edad y pagos son proveedores sustituibles; desarrollo usa adaptadores fake explícitos y producción rechaza su activación mediante configuración validada.

## Topología de sesión

Propuesta de mismo origen público con enrutamiento de `/api` y `/hubs` al backend; Next.js sirve UI. Cookie de sesión HttpOnly/Secure y protección CSRF en mutaciones. Navegación de servidor transmite de forma controlada el contexto necesario al backend. Si se elige BFF tokenizado, tokens quedan en servidor y la API valida emisor/audiencia/firma; no confiar en un encabezado de usuario enviado desde el navegador.

CORS no es autorización y no cubre por sí mismo el origen de WebSockets. La conexión del hub y cada operación comprueban cuenta, recurso y restricciones. Reautenticar o cerrar conexiones al revocar sesión; no dar permisos permanentes por pertenecer a un grupo SignalR.

## Transacciones y eventos

Una mutación guarda su agregado y una entrada outbox en la misma transacción local. Worker reclama lotes con leases, procesa y confirma; entrega al menos una vez. Cada consumidor deduplica `event_id` y registra intento/error. Backoff y cola de fallos visibles. No marcar procesado antes de terminar ni prometer exactly-once distribuido.

Versiones de permisos y estado de moderación viajan en eventos. Un evento de publicación anterior no puede resucitar una retirada posterior. Lectura de contenido siempre aplica estado actual de acceso, aunque feed/búsqueda se actualicen después. Los contadores son proyecciones reparables, nunca prueba de autorización.

Cambios entre módulos usan contrato explícito. Operaciones que necesitan atomicidad local, como crear membresía con sus capacidades vigentes, documentan la unidad transaccional. Para proveedores externos, compensación y conciliación, no una transacción SQL abierta mientras se espera red.

## Política de acceso central

`CanViewContent(viewer, resource, context)` combina: estado de cuenta y recurso, audiencia, privacidad efectiva, membresía, bloqueos, clasificación, mercado, garantía de edad y consentimiento de navegación. Devuelve decisión y razón interna; la respuesta externa evita revelar objetos privados.

Orden propuesto: retirada/suspensión → mercado/categoría → audiencia/membresía/bloqueo → edad/consentimiento → proyección de campos. No basta filtrar después de serializar ni autorizar solo el post omitiendo sus adjuntos. Administradores requieren un propósito operativo y permiso específico; no se incorpora un bypass universal de superusuario a cada consulta.

## Medios protegidos

Carga autorizada a zona privada → finalizar con metadatos comprobados → validación/procesamiento aislado → clasificación/revisión → derivados listos → distribución autorizada. Errores transitorios distinguidos de rechazo; originales pendientes no se publican.

Para contenido protegido, la entrega pasa por una comprobación de política en borde/proxy y firma con versión del recurso. No almacenar explícitos en URLs públicas permanentes ni considerar un blur como seguridad. Usar caché que revalide autorización y mecanismo de retirada/invalidation probado. Si un proveedor solo ofrece URLs firmadas no revocables, documentar exposición residual hasta expiración y no afirmar revocación instantánea; la elección debe cumplir la puerta de salida de acceso adulto.

Procesadores separados con límites de CPU/memoria/tiempo y formatos admitidos. Variantes generales pueden usar distribución pública solo si sus políticas lo permiten. No mezclar claves, dominios o cachés que filtren un derivado restringido como público.

## Resiliencia y extensibilidad

Timeout por proveedor, cancelación propagada, reintentos solo seguros e idempotencia. No reintentar automáticamente una operación de pago sin clave estable. Lecturas pueden degradar conservando datos ya autorizados; fallar edad/política no abre acceso.

Readiness valida dependencias esenciales; liveness verifica proceso sin reiniciarlo por una cola pendiente. Tracing con correlación y etiquetas de operación, sin texto privado ni tokens. Escalar worker y API de forma independiente y medir presión de DB/conexiones antes de multiplicar instancias.

## ADR iniciales

ADR-01 monolito modular; ADR-02 sesión/same-origin; ADR-03 PostgreSQL y límites de módulos; ADR-04 outbox e idempotencia; ADR-05 acceso adulto/medios; ADR-06 proveedor de edad; ADR-07 hosting y contratos; ADR-08 planes y derechos; ADR-09 estrategia de feed; ADR-10 recuperación de datos. Cada ADR registra contexto, decisión, consecuencias, alternativas relevantes y evidencia. Los proveedores aún no seleccionados permanecen pendientes.
