# BuzzUp trazabilidad de Magic4rt4

Magic4rt4 aporta la idea y los flujos iniciales; BuzzUp es una red social web generalista nueva. El análisis de Android fue estático: 52 archivos Java principales y 52 layouts. No se certificó ejecución en emulador; el intento Gradle se detuvo en resolución offline del plugin. [Diagnóstico original](../docs/reference/MAGIC4RT4_DIAGNOSTICO.txt).

La siguiente tabla conserva las capacidades encontradas, su estado observado y el destino. Una pantalla o dependencia no prueba que una integración funcione.

| Capacidad original | Estado observado | Destino en BuzzUp |
| --- | --- | --- |
| Registro y acceso por correo | Lógica existente; validación/progreso incompletos | AUTH con datos reales privados, verificación y recuperación |
| Sesión y cierre de sesión | Implementados; token guardado adicionalmente en preferencias | Sesiones seguras revocables; sin token público |
| Google/Facebook | Dependencias presentes; flujo no validado | Acceso adicional opcional, especificación posterior |
| Perfil y edición | Nombre, usuario, bio, avatar y contadores | Perfil general, presentación por username y visibilidad por campo |
| Seguidores/seguidos | Lecturas y escrituras Firebase | Relaciones transaccionales, solicitudes y bloqueos |
| Publicación de imagen | Selección/recorte/subida/descripción | Editor con borradores, varios formatos y pipeline de medios |
| Editar/borrar publicaciones | Lógica existente | Control de versión, ownership, retirada de derivados/proyecciones |
| Likes y recuentos | Lógica existente | Unicidad, idempotencia y avisos agrupados |
| Comentarios | Pantallas/adaptadores/lógica | Hilos, respuestas, permisos y moderación |
| Guardar posts | Lógica y sección personal | Colecciones privadas, autorización al volver a leer |
| Feed general y seguidos | Arte 1/Arte 2; lecturas amplias sin paginar | Para ti/Siguiendo y categorías generales |
| Detalle de publicación | Varias clases similares | Permalink único con navegación, visor y conversación |
| Búsqueda de usuarios | Consulta Firebase por texto; listeners acumulables | Búsqueda multipestaña con cancelación y límites |
| Categorías | Pintura, dibujo, cerámica y escultura | Temas administrables; esas disciplinas son opciones, no límite |
| Chat de texto | Flujo existente con problemas de UID/lectura y consultas globales | Persistencia por conversación, solicitudes y reconexión |
| Notificaciones sociales | Registros y adaptadores | Avisos estructurados y preferencias |
| Servicio FCM | Parcial; manifiesto/recepción requieren revisión | Tiempo real web y canales futuros, sin trasladar errores |
| Ajustes de privacidad/tema | UI con handlers vacíos | Configuración funcional y temas accesibles |
| Términos | Pantalla existente | Normas/versiones ES/EN y aceptación trazable |
| Denunciar | Solo aviso visual en menú de post | Caso persistido, respuesta, moderación y apelación |
| Catálogo de productos | Lectura/publicación de título, precio, descripción e imagen | Marketplace opcional tras núcleo social |
| Tienda en perfil | Cuadrícula de productos | Capacidad opcional de creador/Studio |
| Carrito | Productos de ejemplo | Carrito real en etapa comercial, no requisito de beta social |
| Pago | Formulario Stripe sin lógica conectada | Suscripciones de capacidades primero; proveedor compatible pendiente |
| Compras | Activity casi vacía; no flujo completo | Historial de suscripción; pedidos de marketplace si se habilita |
| Pantalla de carga | Espera fija con GIF | Primera pantalla útil y estados recuperables |
| Navegación Atrás | Termina proceso Android | Navegación web y retorno de foco/scroll correctos |

Nuevos módulos de BuzzUp: comunidades/clubs, cuentas privadas, control por campo, bloqueo/silencio, menciones/citas, contenido multimedia adicional, acceso adulto/edad/consentimiento, suscripciones/derechos, moderación real, apelación, ES/EN y operación global por mercado.

Las clases Android no se portarán directamente. Se reconstruyen casos de uso y reglas en la arquitectura definida. Colecciones completas de Firebase, listeners en cada fila, actividades falsas para fragments y pagos aparentes no son patrones a conservar.
