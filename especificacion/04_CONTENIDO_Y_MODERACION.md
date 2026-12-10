# BuzzUp contenido, acceso adulto y moderación

Estado: diseño de producto y operación. Contenido sexual explícito consensuado está admitido como dirección del propietario; su habilitación depende de categorías, evidencia, mercados, proveedores y operación preparados. Las obligaciones concretas por territorio requieren revisión especializada antes de operar allí. Este documento no certifica cumplimiento universal.

## Clasificación independiente de audiencia

| Código | Clase | Distribución propuesta |
| --- | --- | --- |
| C0 | Contenido general admitido | Según audiencia y estado del autor |
| C1 | Temas adultos/contexto delicado sin explicitud | Advertencia por categoría cuando corresponda |
| C2 | Desnudez no sexual, artística o educativa | Clasificación y controles definidos por mercado |
| C3 | Contenido sexual explícito consensuado entre adultos | Cuenta elegible, comprobaciones aplicables, consentimiento de navegación y revisión previa |
| C4 | Violencia gráfica contextual | Evaluación específica; no se admite violencia extrema por defecto |
| CX | Contenido prohibido | Sin distribución; revisión/evidencias y respuesta por riesgo |

Una publicación puede tener varias etiquetas: no reducir todo a `nsfw=true`. Sexo, desnudez y violencia son categorías distintas. Un autor no convierte material prohibido en permitido etiquetándolo. La categoría del post, adjuntos, cita, respuesta y comunidad se evalúa sin usar clasificación más baja para evadir controles.

## Acceso C3

Condiciones acumulativas: cuenta activa, mercado habilitado, garantía de edad adecuada y vigente, preferencia voluntaria activa, audiencia permitida, ausencia de bloqueo y publicación aprobada. Un fallo en una condición impide entregar contenido y medios. Un check «soy mayor» no sustituye una comprobación requerida.

Ofcom indica que los servicios que permiten pornografía sujetos a su régimen deben aplicar controles de edad altamente efectivos. La solución de verificación de la Comisión Europea busca acreditar el umbral de edad preservando datos personales. Son referencias para diseñar mercados y privacidad; no sustituyen revisar el encaje de BuzzUp. [Ofcom](https://www.ofcom.org.uk/online-safety/protecting-children/age-assurance), [Comisión Europea](https://digital-strategy.ec.europa.eu/en/policies/eu-age-verification).

**AGE-01 Flujo:** explicación de finalidad → proveedor compatible → resultado firmado validado → garantía interna con método, ámbito, fecha y expiración → activar preferencias. Estado `pending`, `passed`, `failed`, `expired` o `revoked`. El proveedor no recibe más contexto del necesario. Evitar almacenar documentos brutos; guardar una referencia y el resultado mínimo cuando sea viable.

**AGE-02 Error:** timeout conserva estado pendiente y permite reintentar con referencia idempotente. Un fallo no se transforma en aprobado por un administrador sin procedimiento autorizado. Edad declarada editada puede invalidar garantías dependientes. Revocar acceso invalida recomendaciones y sesiones de medios restringidos.

**AGE-03 Separación:** usuario mayor declarado, edad acreditada, identidad verificada, creador acreditado y suscriptor son estados distintos. El pago no demuestra edad ni consentimiento. Comprobar quién puede publicar material explícito no equivale a comprobar quién puede verlo.

## Edad, derechos y consentimiento de participantes

**CONS-01** Antes de distribuir C3, identificar a los participantes representados y establecer evidencia suficiente de adultez y consentimiento para creación/publicación. La autodeclaración del uploader no constituye prueba completa de todos los participantes. Definir el procedimiento exacto y los requisitos de cada mercado/proveedor antes de activar subidas C3.

**CONS-02** Vincular evidencias a versión del contenido, participantes, alcance del permiso y revisión. Acceso reservado a personal acreditado, no a todos los moderadores ni a miembros del club. Registrar quién consulta y por qué. Un dato de identidad editado no reescribe la evidencia histórica.

**CONS-03** Canal para persona representada que no tiene cuenta. No exigir pagar ni publicar documentos en una denuncia pública. Reclamación urgente puede poner distribución en cuarentena mientras se evalúa; proteger identidad de quien reporta. Retención, respuesta y retirada se determinan con reglas explícitas.

**CONS-04** Material sintético: propuesta de etiquetado obligatorio para generación significativa; prohibir sexualización sin consentimiento de personas reales y cualquier representación sexual de menores o de edad ambigua. La admisión de material sexual totalmente sintético adulto y sus criterios queda pendiente; no se habilita automáticamente por D07.

## Reglas globales propuestas

Se prohíben explotación sexual de menores, material íntimo sin consentimiento, coerción, extorsión, trata/explotación, amenazas creíbles, acoso dirigido, exposición de datos privados, fraude, malware y suplantación engañosa. Reclamaciones de derechos tienen proceso propio. Diferenciar crítica, sátira y desacuerdo de una infracción dirigida.

Describir en ambas lenguas ejemplos concretos por categoría, agravantes, excepciones contextuales legítimas y posibles medidas. Contenido sexual no admite menores en pantalla/fondo o contexto de participación, aunque el uploader etiquete adultos. Propuesta inicial: excluir directo sexual, servicios sexuales presenciales, venta de material no autorizado y gore extremo; confirmar catálogo final antes de salida.

Los perfiles, avatares, portadas, nombres de clubs, títulos de avisos y previews públicas deben cumplir una clasificación apta para las superficies donde aparecen. No incorporar miniaturas explícitas en correos o enlaces externos. Preferencias del usuario no rebajan normas globales.

## Flujo operativo

1. **Recepción:** denuncia con motivo, objeto y contexto mínimo; denuncia de participante afectado tiene canal específico. Deduplicar por persona/objeto/motivo sin impedir información nueva.
2. **Clasificación:** tipo, severidad, mercado, idioma, categoría y urgencia. Una señal automática aporta evidencia, no sentencia definitiva para todos los casos.
3. **Contención:** ocultar/cuarentena según riesgo y regla; conservar evidencia mínima protegida; excluir de búsqueda, CDN y notificaciones.
4. **Asignación:** revisor con permiso y capacitación; lease con vencimiento y control de versión. Priorizar urgencias y agrupar reportes del mismo objeto.
5. **Decisión:** regla/version aplicada, motivo, alcance y duración; acciones permitidas por rol; notificar sin identificar denunciantes.
6. **Apelación:** motivo y contexto adicional, ventana propuesta de 30 días pendiente de requisitos de mercado; revisión distinta de la inicial cuando sea viable y obligatorio. Si no hay independencia, escalar y no declararla ficticiamente.
7. **Cierre:** resultado, ejecución de restauración/retirada, confirmación de jobs, auditoría y posibilidad de seguimiento.

Material C3 nuevo o editado significativamente entra a revisión previa como propuesta de operación. Vencimiento de un plazo o ausencia de revisor nunca supone aprobación automática. Si el equipo no tiene capacidad, las subidas quedan pendientes o se pausa esa capacidad conservando borradores.

## Roles operativos

| Rol | Puede | No obtiene por defecto |
| --- | --- | --- |
| Moderador de comunidad | Aplicar reglas de su comunidad y gestionar miembros | Sanción global, evidencia de identidad o mensajes ajenos |
| Revisor de plataforma | Evaluar casos asignados y medidas autorizadas | Acceso indiscriminado a todo contenido privado |
| Especialista C3 | Revisar categoría y garantías autorizadas | Exportar documentos o compartir evidencia |
| Revisor de apelación | Revisar decisión y evidencia pertinente | Resolver su propio caso inicial como revisión independiente |
| Responsable urgente | Contener distribución, revocar acceso y coordinar incidente | Borrar evidencias sujetas a retención |
| Auditor | Consultar trazas necesarias | Cambiar decisión sin permiso adicional |

Acceso con MFA, dispositivos autorizados y principio de mínima información. Hacer visible la clasificación antes de abrir medios, permitir revisión sin reproducción automática y rotación/pausas para material perturbador.

## Disponibilidad y compromisos

No hay número de moderadores ni turnos comprometidos. Se documentarán persona de guardia, suplente, canales y procedimiento urgente antes del lanzamiento público. No publicar SLA de 24/7 ni resolución en minutos sin cobertura y medición. Un proceso automatizado puede contener distribución de alto riesgo; no sustituye una obligación humana pendiente.

Métricas: tiempo a contención por severidad, edad de cola, casos no asignados, decisiones revertidas, reincidencia y cobertura de idiomas. Volumen de reportes no equivale a culpabilidad; un ataque coordinado de denuncias no debe producir una sanción global automática sin criterio.

## Casos de aceptación

Probar C3 con preferencia activa pero edad expirada; cuenta elegible en país deshabilitado; miniatura filtrada por OG; URL copiada a otra sesión; aprobación de versión anterior tras edición; apelación de suspensión; reporte de persona sin cuenta; revisor sin permiso; pérdida de CDN; bloqueo posterior a una cita; cambio de preferencia con pestañas abiertas; jobs que intentan restaurar contenido retirado; falta de personal y cola que no avanza.

El paquete de lanzamiento incluye normas ES/EN, matriz de mercados, verificación de participantes/edad, proveedores compatibles, canal de reclamación, runbook de urgencia, retención de evidencia y pruebas de retirada completas.
