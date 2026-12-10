# BuzzUp suscripciones y operación

## Modelo comercial confirmado

La suscripción mejora capacidades de la cuenta. Crear clubs/comunidades requiere una suscripción elegible; participar puede ser gratuito. Verificación es una capacidad a diseñar, sin equiparar pagar con acreditar identidad/edad. No se ha solicitado establecer una venta por publicación sexual ni pagos directos entre usuarios.

## Catálogo inicial propuesto

| Capacidad | Gratuito | Suscripción | Regla |
| --- | --- | --- | --- |
| Publicar, seguir y conversar | Sí, con cuotas | Sí, con cuotas ampliadas si procede | Reglas de conducta iguales |
| Participar en comunidad | Sí si es admitido | Sí si es admitido | Pago no evita bans o requisitos |
| Crear club/comunidad | No | Sí, según límite del plan | Comprobado al crear en backend |
| Personalización | Tema y perfil base | Opciones adicionales por definir | Accesibilidad esencial gratuita |
| Estadísticas propias | Básicas | Herramientas adicionales por definir | No dar acceso a datos privados ajenos |
| Insignia de plan | No | Identifica suscripción | Texto claro; no significa identidad verificada |
| Solicitar verificación de identidad | Modelo pendiente | Puede incluir revisión/proceso | Resultado depende de comprobar, no del pago |
| Seguridad, denunciar y apelar | Incluidas | Incluidas | Sin ventaja de legitimidad por pagar |
| Ver contenido C3 permitido | Según elegibilidad/preferencia | Mismas condiciones | No vender eludir edad o consentimiento |

Nombres comerciales, precios, monedas, impuestos, renovación y cuotas no están definidos. No crear una tarifa ficticia. El catálogo tendrá versiones y el checkout mostrará precio total, periodo, fecha de renovación y condiciones de cancelación en ES/EN.

## BIL-01 Checkout

Servidor selecciona priceId/moneda/mercado permitidos; cliente no decide el importe ni los derechos. Crear checkout idempotente ligado a cuenta. Redirección del proveedor no activa el plan; webhook autenticado y conciliación determinan estado. No almacenar datos completos de tarjeta.

La admisión de contenido explícito afecta la aceptación del negocio completo por el proveedor, aunque se cobren capacidades y no cada publicación. Stripe indica que no trabaja con negocios que ofrecen/venden las categorías adultas descritas en su política. Por ello no se fija Stripe como proveedor de BuzzUp ni se asume que cambiar el concepto del cobro resuelva la restricción. Obtener aceptación contractual del modelo real. [Política oficial](https://support.stripe.com/questions/prohibited-and-restricted-businesses-faqs).

El puerto `IBillingGateway` soporta checkout, estado, cancelación, refund y verificación de eventos; fake para desarrollo y sandbox para integración. Proveedor final pendiente. No activar un adaptador fake en producción.

## BIL-02 Derechos y clubs

Los derechos se calculan desde hechos de suscripción verificados y una versión del plan, nunca desde un badge enviado por cliente. Crear un club consume una cuota atómicamente. Dos peticiones concurrentes no pueden crear ambos si queda una unidad.

Cancelar al final del periodo mantiene derechos hasta la fecha pagada; impago usa estado y periodo de gracia propuestos de 7 días, pendientes de definir con negocio/proveedor. Avisar antes de perder funciones. Al vencer: conservar club/miembros/contenido; bloquear nuevas creaciones y capacidades premium; mantener administración básica, seguridad y moderación. El modo exacto de publicación del club vencido es una decisión pendiente, con propuesta de continuidad de participación.

Transferir propiedad exige aceptar al receptor y validar que puede asumirla. Un moderador delegado puede ser gratuito. Cerrar una cuenta propietaria requiere transferir o archivar; no dejar clubs sin responsable mediante borrado accidental. Ninguna suscripción evita una suspensión de contenido o cuenta.

## BIL-03 Cambios y disputas

Cambio de plan informa cuándo se aplica y prorrateo si existe; no calcularlo por separado del proveedor sin contrato. Registrar reembolsos, chargebacks y correcciones con auditoría. Una disputa suspende los derechos comerciales pertinentes según política, no permite borrar evidencia ni inferir infracción social automáticamente.

Reintentos y eventos tardíos se reconcilian con estado/periodo externo. Ordenar eventos por versión efectiva y consultar proveedor cuando un evento atrasado podría deshacer uno nuevo. Verificar firma antes de parsear como hecho confiable; guardar recibo durable y deduplicar ID de evento.

## Entornos y despliegues

Desarrollo local sin contenido real sensible; staging con cuentas y datos sintéticos; producción con secretos, medios y accesos separados. Mantener SDK y lockfiles; imágenes de contenedor fijas y actualizadas mediante cambios revisados. No reutilizar claves de proveedores entre entornos.

CI valida cambios relevantes; artefacto trazable al commit; migraciones revisadas y compatibles con versión anterior cuando corresponda. Desplegar aplicación y worker considerando versiones de eventos. Feature flags por capacidad/mercado no sustituyen autorización; apagar una función no deja su endpoint desprotegido.

## Proveedores y disponibilidad

Antes de contratar: aceptación expresa de contenido/UGC del modelo, mercados y edad; almacenamiento/CDN/transcodificación; reclamaciones y retirada; políticas de retención; exportación; regiones; soporte; costes y límites. Next.js no obliga a alojar en Vercel; SignalR no obliga a una nube concreta.

La ausencia de presupuesto no impide diseñar/construir localmente. La activación pública requiere seleccionar recursos y fijar límites que se puedan sostener. No inventar capacidad mundial, costes mensuales o cobertura humana ya contratados.

## Modelo de capacidad y costes

Registrar hipótesis por escenario: usuarios activos diarios, concurrencia de lectura, publicaciones/día, media por post, minutos de vídeo subido/visto, conexiones de chat, verificaciones nuevas y casos de moderación. Separar storage, transferencia, CPU de procesado, DB, logs, email, verificación y operación humana.

Fórmulas de planificación: almacenamiento nuevo = cargas aprobadas × bytes medios × factor de derivados; transferencia = reproducciones/vistas × bytes realmente servidos; revisión humana = casos × tiempo medio por tipo. Añadir fallos/reintentos y retención. No multiplicar solo usuarios registrados para estimar vídeo.

Alarmas de consumo y cuotas operativas; al superar umbral: limitar nuevas cargas/bitrate o pausar capacidad según plan, explicando al usuario y conservando borradores. No cortar acceso a exportación, seguridad o reclamaciones por costes comerciales.

## Observabilidad y objetivos

Objetivos provisionales para una beta: éxito de lectura/escritura, p95 de operaciones, retraso de outbox, tiempo de procesamiento, frescura de feed y backlog de moderación. Los números de tráfico, disponibilidad y tiempo de respuesta se fijarán tras medir y asignar presupuesto. No publicar un SLO que la arquitectura y el equipo no han validado.

Trazas por operación/correlationId; alertas con responsable y runbook. Métricas no llevan texto de mensajes, nombres reales, verificaciones brutas ni categorías sexuales asociadas innecesariamente a personas. Revisar cardinalidad y coste de logs. La telemetría del frontend requiere decisiones de privacidad/consentimiento acordes al mercado.

## Runbooks mínimos

| Incidente | Contención y recuperación |
| --- | --- |
| Exposición de contenido restringido | Pausar distribución, revocar acceso/invalidation, proteger evidencia y evaluar alcance; verificar antes de reactivar |
| Cuenta operativa comprometida | Revocar sesiones/tokens, retirar permisos, revisar acciones y restaurar con auditoría |
| Caída de edad/política | Cerrar acceso afectado; mensajes claros; reconciliar después sin aprobaciones masivas |
| Procesador de medios atascado | Aislar jobs/archivos, limitar recursos y reintentar con versión de pipeline |
| Error de facturación | Detener mutación errónea de derechos, conciliar proveedor y comunicar resultado real |
| Backlog sin moderadores | Escalar al responsable; pausar subidas dependientes de revisión; no aprobar por tiempo |
| Restauración de DB | Modo mantenimiento, restaurar, reaplicar supresiones, reconciliar objetos/outbox y probar acceso antes de servir |
| Coste anormal/abuso | Identificar acción/cuenta/ruta, límites proporcionales, conservar funciones esenciales |

Retención, RPO y RTO quedan por fijar con proveedor/presupuesto; ensayar backup/restauración y documentar duración real. Una copia existente no prueba recuperación.

## Organización

Responsables por función: producto, desarrollo, operación, moderación, especialista de confianza y soporte comercial. Una persona puede asumir varios roles, pero permisos y conflictos se mantienen separados. No hay turnos definidos: el lanzamiento necesita número de personas, cobertura ES/EN, relevo y contacto urgente. No asumir disponibilidad «a cualquier hora» como una guardia estable.
