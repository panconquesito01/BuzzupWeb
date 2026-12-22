# BuzzUp datos, contratos y permisos

Modelo lógico propuesto; migraciones y OpenAPI se generan y verifican al implementar. No es un esquema SQL ya desplegado. Aplican límites de [funcionalidades](01_FUNCIONALIDADES.md) y fronteras de [arquitectura](05_ARQUITECTURA_HEXAGONAL.md).

## Convenciones

IDs públicos opacos UUID; timestamps UTC con offset explícito en API; fechas de nacimiento como fecha civil sin hora. Versiones de concurrencia independientes del reloj. DTOs en camelCase, tablas/columnas según convención única acordada. Enum estable serializado por códigos documentados; añadir un estado requiere comportamiento de cliente desconocido.

Unicidad se protege en base de datos, no solo consultando antes. Feeds por `(published_at, id)` con cursor opaco validado, ligado a consulta/filtros; no incorporar PII en cursores. Mensajes por `(conversation_id, sequence)`. Texto y rutas nunca se usan directamente para construir SQL, claves de objeto o comandos.

## Entidades y restricciones

| Agregado/tabla lógica | Campos y restricciones principales |
| --- | --- |
| Account | id, normalizedEmail único, status, locale, timezone, createdAt, version; credenciales con Identity |
| PrivateIdentity | accountId único, nombres reales, fecha de nacimiento, país declarado, version; acceso propio/especializado |
| Profile | accountId, normalizedUsername único, displayMode, bio, avatarId, coverId, accountPrivacy, version |
| ProfileFieldVisibility | accountId+field únicos, audience; no incluir credenciales/documentos como campos publicables |
| Verification | subjectId, kind, status, providerRef, policyVersion, checkedAt, expiresAt, identityVersion |
| PolicyAcceptance | accountId+policyId+version, acceptedAt, locale, contexto mínimo |
| Session | accountId, revocationVersion, expiry, lastSeen, deviceLabel aproximado; no token en logs |
| FollowRequest | requesterId+targetId únicos, status, createdAt, version |
| Follow | followerId+followeeId únicos; prohibido self-follow |
| Block/Mute | ownerId+targetId únicos, alcance y expiración del mute |
| Post | authorId, communityId opcional, kind, lifecycle, audience, publishedAt, activeRevisionId, accessVersion |
| PostRevision | postId+revision únicos, body, createdAt, classificationVersion, reviewStatus |
| PostMedia | postId+mediaId únicos, posición única y metadatos de accesibilidad |
| MediaAsset | ownerId, privateStorageKey, detectedType, dimensions/duration, bytes, processingStatus, accessVersion |
| ContentClassification | resourceId, categories, source, policyVersion, revision, reviewerRef |
| ParticipantConsent | contentRevisionId, participantRef, evidenceRef protegida, alcance y reviewStatus |
| Comment | authorId, postId, parentId opcional, body, lifecycle, version; el parent pertenece al mismo hilo |
| Reaction | actorId+postId+kind únicos; like único inicial |
| Repost | actorId+originalId únicos; referencia, sin copiar medios |
| Quote | postId y originalId; elegibilidad del original en lectura |
| Poll/PollOption/PollVote | opciones de encuesta, closesAt, voterId+pollId únicos; cierre de servidor |
| Collection/CollectionItem | ownerId, nombre, privacidad; collectionId+postId únicos y orden |
| Community | ownerId, normalizedSlug único, type, classification, status, rulesVersion, version |
| Membership | communityId+accountId únicos, role, status, joinedAt |
| Conversation/Member | type, participants; claves únicas para conversación directa normalizada |
| Message | conversationId+sequence únicos, senderId+clientMessageId únicos, body/attachmentRef, createdAt |
| ReadReceipt | conversationId+memberId únicos, lastReadSequence monótona |
| Notification | recipientId, kind, actor/resource refs, groupedKey, readAt; sin preview sensible embebida |
| Report/Case | reporterRef, resourceRef, reason, risk, status; deduplicación con posibilidad de ampliar |
| Decision/Appeal | ruleVersion, action, actor, scope, duration, reason; apelación referencia decisión |
| Plan/Subscription | providerRef, status, periodEnd, priceVersion, cancelAtEnd |
| Entitlement | accountId, capability, limit, source, validFrom/Until; derivado de hechos verificados |
| Outbox/Inbox | eventId único, type, schemaVersion, aggregateVersion, attempts, nextAttemptAt |
| AuditEntry | actor, purpose, operation, target, timestamp, correlationId; evidencia protegida separada |

## Índices y consistencia

Índices de posts por autor/publicación, comunidad/publicación y lifecycle; relaciones en ambos sentidos; membresías por usuario/comunidad; mensajes por conversación/secuencia; colas por estado/prioridad/creación; outbox pendiente por próxima ejecución. Medir planes de consultas antes de añadir índices que encarezcan todas las escrituras.

No usar arrays JSON para sustituir claves relacionales en likes/miembros/votos. JSON puede servir para payload versionado de eventos y preferencias limitadas. Consultas de lectura proyectan solo campos necesarios y evitan N+1. Pruebas de integración usan PostgreSQL real para SQL, unicidad, transacciones y concurrencia.

Contadores de likes/miembros son reparables desde registros únicos. Aceptar duplicado de evento no vuelve a incrementar. Métricas de interacción no conceden permisos. Las garantías de identidad se vinculan a su versión; modificar datos no actualiza la revisión anterior.

## Estados separados

| Objeto | Estados propuestos | Transiciones relevantes |
| --- | --- | --- |
| Post | draft, processing, pendingReview, published, authorWithdrawn, policyRemoved | Publicar solo revisión aprobada cuando requiere revisión; retirar revoca acceso |
| Media | initiated, uploaded, validating, processing, ready, rejected, failed, quarantined, deleted | failed permite reintento; rejected requiere nueva entrada/corrección |
| FollowRequest | pending, accepted, rejected, cancelled | Una aceptación compite con cancelación usando versión |
| Membership | pending, active, bannedLocally, left | Silencio se guarda como preferencia independiente; no equivale a suspensión global |
| Case | received, triaged, assigned, underReview, decided, closed | Reasignación y conflictos registrados |
| Appeal | submitted, assigned, reviewing, upheld, overturned, dismissed | Restauración aplica estado actual y revisiones posteriores |
| Subscription | incomplete, active, pastDue, cancelAtEnd, expired, cancelled | cancelAtEnd puede ser atributo de active según proveedor; mapear explícitamente |

Audiencia, categoría, revisión, estado de cuenta y suscripción son dimensiones distintas. No crear estados combinados como `privateAdultPremiumPublished`.

## Matriz de acceso

| Operación | Visitante | Usuario activo | Propietario | Moderador de club | Plataforma con permiso |
| --- | --- | --- | --- | --- | --- |
| Leer post general público | Si mercado/acceso lo permite | Si no bloqueado/restringido | Sí, salvo retirada operativa | Como usuario | Según propósito |
| Leer post de seguidores | No | Solo vínculo aceptado y audiencia | Sí | No por ser moderador externo | Solo capacidad autorizada |
| Leer C3 | No | Todas las condiciones de acceso adulto | No evita controles por autoría | No evita controles por rol | Acceso operativo especializado |
| Editar post | No | No | Sí con versión/reglas | Retirar del club, no reescribir autoría | Acción motivada específica |
| Crear comunidad | No | Solo derecho de suscripción vigente | Igualmente requiere derecho | No por rol delegado | Creación operativa auditada si existe |
| Gestionar miembros | No | No | En su comunidad | Según permiso delegado | Según caso |
| Leer nombres/datos privados | No | Solo campos compartidos | Sus datos | No por rol | Solo propósito y permiso de identidad |
| Leer conversación | No | Solo miembro elegible | Miembro, no dueño universal | No | Caso especializado y trazado |
| Consultar evidencia | No | Solo resultado propio pertinente | No acceso a documentos ajenos | No | Permiso de evidencia y caso |
| Resolver apelación | No | Presentar la propia | No decidir la propia | Solo reglas locales permitidas | Revisor autorizado y conflicto resuelto |

No devolver datos privados con un flag `hidden`; omitirlos del DTO. Para un objeto cuya existencia no debe revelarse, usar respuesta no disponible/404 consistente; 403 para capacidad conocida sin permiso. Documentar cada endpoint, evitando diferencias de tiempo/mensaje que enumeren cuentas.

## Superficie HTTP propuesta

Prefijo `/api/v1`. Contratos de entrada explícitos, OpenAPI con operationId estable, errores Problem Details y códigos de producto. Los endpoints siguientes agrupan capacidades; el contrato generado detallará todos los campos/respuestas antes de implementar cada historia.

| Recurso | Operaciones |
| --- | --- |
| `/auth` | register, verify-email, login, logout, recover, reset; sesiones y MFA |
| `/me` | perfil, identidad privada, visibilidad, preferencias y exportación/borrado |
| `/profiles/{username}` | proyección visible, publicaciones y relaciones permitidas |
| `/relationships/{accountId}` | follow/request/unfollow/block/mute y estado del vínculo |
| `/media/uploads` | iniciar, finalizar, consultar estado y cancelar carga propia |
| `/drafts` | crear, actualizar con versión, listar y descartar |
| `/posts` | publicar idempotente, leer, editar, retirar, comentarios/reacciones/citas |
| `/feeds/{kind}` | páginas por cursor y preferencias elegibles |
| `/search` | consulta/tipo/filtros/cursor con límites |
| `/collections` | CRUD privado y elementos |
| `/communities` | crear con entitlement; miembros, reglas, posts y moderación local |
| `/conversations` | crear directa, solicitudes, páginas de mensajes y read cursor |
| `/notifications` | páginas, leído y contador |
| `/adult-access` | requisitos, sesión de proveedor, resultado y preferencias |
| `/reports` | crear, seguimiento propio y contexto adicional |
| `/appeals` | crear contra decisión propia y estado |
| `/subscriptions` | catálogo, checkout, estado, cancelar/gestionar |
| `/webhooks/{provider}` | firma validada, deduplicación y procesamiento durable |
| `/admin/cases` | asignación, evidencia pertinente, decisiones y auditoría |

## Convenciones de contrato

Mutaciones sensibles usan CSRF, autenticación y autorización. POST que puede duplicar recursos acepta `Idempotency-Key`, ligada a cuenta/operación/hash del cuerpo; cuerpo distinto con la misma clave produce conflicto. Propuesta de retención de claves: 24 horas para publicación, más si el negocio lo exige. Mensajes usan además clientMessageId persistido.

Edición usa `ETag`/`If-Match` o `expectedVersion` según convención única; conflicto 409/412 documentado. No reemplazar un agregado entero con campos del cliente sin allowlist: evita cambiar rol, status, propietario o precio de plan por mass assignment.

Errores incluyen `type`, `title`, `status`, `code`, `traceId` y errores por campo cuando proceda, sin stack. UI traduce `code`; no depende de comparar mensajes en inglés. Para 429, `Retry-After`. Para publicación en procesamiento/revisión, 202 con recurso consultable. Para eliminar de forma idempotente, resultado uniforme sin filtrar estado ajeno.

## Tiempo real

Eventos cliente: MessageCreated, NotificationCountChanged, ContentAccessChanged, SessionRevoked y ProcessingStatusChanged. Incluyen ID, versión, tipo y mínimo necesario. El cliente deduplica y recupera estado por API tras desconexión. Un evento no concede acceso por sí mismo. Secuencias de lectura solo avanzan, no retroceden por mensajes fuera de orden.

## Datos personales y retención

Visibilidad de nombre real, bio, ciudad/enlaces y contacto de perfil se configura por campo; campos de autenticación, evidencias, documento, resultados técnicos y dirección de facturación no son atributos públicos. Si se ofrece correo de contacto público, es un dato de perfil separado con advertencia y control explícito.

Plazos exactos para cuenta, contenido retirado, mensajes, evidencias, backups y auditoría se fijan por finalidad/mercado. Exportación y borrado consideran derivados, índices, colas, backups y restauraciones; no afirmar borrado instantáneo universal. Restaurar una copia no debe publicar contenido retirado ni reactivar una cuenta eliminada: aplicar diario de supresiones y revocaciones.

## Incremento implementado: edición de publicaciones (2026-12-13)

PUT /api/v1/posts/{id} modifica solo publicaciones propias activas con sesión, CSRF y acuerdos actuales. Requiere requestId y revision; conserva identidad e interacciones, actualiza atómicamente texto/etiquetas/selección/audiencia/descripciones y detecta concurrencia. Véase [contrato y límites](../docs/tecnica/EDICION_DE_PUBLICACIONES.md). La clasificación sensible continúa deshabilitada en este incremento.

## Título opcional (2026-12-13)

Confirmado por el propietario: título general opcional, separado de la descripción y presentado en negrita. Incremento implementado: title de hasta 200 caracteres en creación, edición y lectura; búsqueda de texto incluye título. El texto alternativo de cada foto permanece independiente. Véase [contrato y límites](../docs/tecnica/COMENTARIOS_Y_EDICION_DE_FOTOS.md).

### Lectura implementada de seguidores/seguidos

`GET /profiles/{username}/people` admite `kind=followers|following`, `offset` opcional (0..100000) y `query` opcional (máximo 100 caracteres). Busca literalmente dentro de las relaciones seleccionadas por username o nombre completo públicamente visible, sin distinguir mayúsculas; admite @ inicial. Filtro previo a páginas de 20, respuesta `{items: PublicProfile[], nextOffset: number|null}`. Los campos privados no participan en el filtro ni en la proyección. Las consultas inválidas devuelven `query_invalid`; el perfil inexistente conserva `profile_unavailable`.

### Notificaciones implementadas

Autenticación obligatoria en /me/notifications. GET admite unreadOnly y cursor, devuelve items/nextCursor/unreadCount/enabled. PUT /{id}/read y /read-all son idempotentes; PUT /preferences acepta {value:boolean} para nuevos avisos dentro de la web. CSRF y actor de sesión, sin recipientId proporcionado por cliente. Los elementos y el contador excluyen fuentes retiradas, relaciones deshechas y contenido no elegible; nombres ocultos no se proyectan. Ver [contrato y semántica](../docs/tecnica/NOTIFICACIONES_Y_NAVEGACION.md).


### Notificaciones en tiempo real y desplazamiento (2026-12-15)

GET /api/v1/me/notifications/events implementa SSE autenticado con invalidaciones sin datos personales, derivadas de commit PostgreSQL. El navegador reconsulta la API autorizada al recibir ready/changed y al reconectar. Sin recipientId del cliente; origen permitido cuando se envía Origin, límite16 conexiones/cuenta, heartbeat10s y revalidación de sesión. Ver NOTIFICACIONES_Y_NAVEGACION.md para semántica y límites.
