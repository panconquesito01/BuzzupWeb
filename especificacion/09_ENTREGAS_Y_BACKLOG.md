# BuzzUp entregas, backlog y aceptación

## Forma de construir

Entregas verticales utilizables con datos reales de prueba. Completar regla, API, persistencia, permisos, UI, ES/EN, prueba y observabilidad de un recorrido antes de multiplicar pantallas incompletas. Calendario y reparto dependen del equipo todavía no definido; no se asignan fechas ficticias.

## Backlog ordenado

| Épica | Historias iniciales | Dependencias | Evidencia de salida |
| --- | --- | --- | --- |
| E00 Decisiones | País operador, categorías, presupuesto y turnos; semántica de identidad/planes | Propietario y futuros responsables | Registro actualizado; pendientes críticos asociados a funciones |
| E01 Fundación | Solución, web, DB, migraciones, contratos, CI y entornos | Stack y convenciones | Build reproducible, dominio aislado, ejemplo vertical probado |
| E02 Identidad | Registro real privado, usuario único, acceso, verificación, sesiones y recuperación | E01 | AUTH-01..04 y pruebas entre cuentas |
| E03 Perfil | Nombre oculto por defecto, visibilidad por campo, avatar, portada y privacidad | E02 y medios base | PRO-01..04; sin PII en DTOs públicos |
| E04 Publicación | Borradores, texto/álbum, publicar/editar/retirar y URL estable | E03, carga protegida, outbox | POST-01..06 y J02/J03 con red interrumpida |
| E05 Relaciones | Seguir, solicitudes, bloquear y silenciar | E02/E03 | REL-01..03; revocación con pestañas activas |
| E06 Conversación | Likes, respuestas, menciones, guardados y citas | E04/E05 | INT/SAVE; no filtrar original restringido |
| E07 Descubrimiento | Siguiendo, Para ti, búsqueda, intereses e idioma | E04/E05/E06 | FEED/SEARCH; cursores estables y elegibilidad |
| E08 Confianza | Reportar, asignar, resolver, restringir, apelar y auditar | E02/E04 y reglas | Colas operables y T16; acceso a evidencia limitado |
| E09 Comunicación | DM/solicitudes, reconexión, avisos y preferencias | E05/E08 | MSG/NOT; persistencia/deduplicación y bloqueo |
| E10 Suscripción | Planes de capacidades, checkout y derechos | Proveedor compatible, E02 | Webhooks/conciliación; no fake en producción |
| E11 Clubs | Crear solo suscriptores; membresías, roles y reglas | E08/E10 | COM; cuota atómica y continuidad tras vencimiento |
| E12 Multimedia | Vídeo/audio, formatos, derivados, subtítulos y cuotas | Pipeline/proveedor/presupuesto | Rechazo/recuperación medidos; sin originales públicos indebidos |
| E13 Acceso adulto | Edad, participantes/consentimiento, revisión, feed voluntario y retirada | E08/E12, mercado/proveedores/operación | Todos los casos AGE/CONS y T05..07/T17 |
| E14 Pulido y salida | Revisión visual, carga, accesibilidad, soporte, recuperación | Recorridos activos completos | Checklist de lanzamiento y evidencia por gate |
| E15 Expansión | Historias, grupos, Studio, marketplace y recomendaciones | Métricas y especificación propia | Regla de producto y operación completas por expansión |

Puede desarrollarse la suscripción con un proveedor fake mientras se valida el real; eso no habilita cobro público. Crear clubs en entornos de prueba usa derechos de prueba explícitos, no una excepción de superusuario que después quede en producción. El núcleo general puede probarse antes de activar categorías adultas; no presentar el alcance parcial como la visión final completa.

## Plantilla de historia lista para desarrollar

Identificador; problema/usuario; resultado; precondiciones; datos; permisos; flujo principal; variantes; errores; concurrencia; idempotencia; límites; estados UI; ES/EN; accesibilidad; analítica mínima; eventos; pruebas; documentación afectada; dependencia y criterio de salida. Solo rellenar apartados que cambian decisiones; evitar texto genérico repetido.

### Ejemplo H-PRO-PRIVACY

Como propietario quiero ocultar mi nombre real y seguir apareciendo por username. Precondición: cuenta activa con nombre visible. Acción: desactivar visibilidad, revisar preview y guardar con versión.

Resultado: nombre privado permanece en mi vista autenticada; DTO público omite nombres; perfil, post, respuesta, mención, búsqueda, aviso y preview usan username. Conservar autoría por ID. Invalidar proyecciones según política; las nuevas respuestas nunca reconstruyen el nombre oculto desde una copia desactualizada.

Fallos: versión en conflicto conserva formulario; red caída no afirma guardado; un usuario ajeno no puede modificar la preferencia; un export comercial no incluye el dato privado. Pruebas: T01/T02, dos sesiones, ES/EN y volver a hacer visible de forma explícita. Datos ya copiados externamente no pueden retirarse por completo: no prometer lo contrario.

### Ejemplo H-COM-CREATE

Suscriptor con una plaza disponible crea comunidad. Validar plan, estado de cuenta, nombre, clasificación y reglas; reservar/consumir cuota dentro de la operación transaccional. Si otra petición consume la última plaza, devolver conflicto de capacidad; conservar formulario. Si pago está pendiente, no conceder derecho por parámetro del cliente.

Al vencer el plan no borrar comunidad. Guardar motivos de creación y derechos usados, separados de permisos de moderación. Pruebas T09/T10/T11 y mostrar claramente el resultado de checkout en ambas lenguas.

## Checklist de lanzamiento

- Producto: funciones activas y limitaciones comunicadas; normas/versiones ES/EN; decisiones críticas cerradas.
- Datos: proyecciones privadas, exportación/borrado, retención y restauración verificadas.
- Confianza: responsables, cobertura, urgencias, apelación y evidencia protegida.
- Acceso adulto: mercados, proveedor/edad/consentimiento, revisión y retirada integral probados.
- Comercial: aceptación del negocio por proveedor, catálogo/renovación/cancelación y conciliación.
- Técnica: build/contratos/migraciones, idempotencia, concurrencia, observabilidad y rollback.
- UX: teclado, lector de pantalla, zoom, móvil con teclado, movimiento reducido y todos los estados.
- Rendimiento: carga representativa y medios reales de prueba; límites sostenibles.
- Agentes: instrucciones y skills auditadas, sin secretos ni ejecución automática no necesaria.

## Qué queda abierto

Presupuesto, equipo, operador/mercados concretos, cobertura de moderación, términos de proveedores, categorías sintéticas/límites de violencia, retención y precios. Se pueden construir modelos y adapters de prueba sin inventar respuestas. El roadmap se actualiza cuando estas decisiones cambian capacidad, orden o criterios de salida.
