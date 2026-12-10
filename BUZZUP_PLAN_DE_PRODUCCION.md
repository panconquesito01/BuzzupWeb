# BuzzUp plan de producto y producción

BuzzUp será una **red social generalista global, en español e inglés**, donde las personas publiquen y conversen sobre cualquier temática admitida por normas claras. La experiencia tendrá feeds, perfiles, seguidores, comunidades, mensajes y multimedia, con diseño propio y arquitectura hexagonal.

El recorrido central es **descubrir → participar → conectar → publicar → volver por las personas y conversaciones**. Facebook, Instagram, X y Reddit son referencias de ambición y calidad; BuzzUp tendrá decisiones de producto propias.

Este plan se desarrolla en los documentos siguientes. Los requisitos, límites y criterios están identificados para implementar y comprobar recorridos completos. La primera vertical social ya está implementada para desarrollo local; el alcance comprobable y las capacidades pendientes están en [README.md](README.md). El resto del documento describe el producto objetivo, no funciones que ya estén todas habilitadas.

## Decisiones del propietario

- Información real al registrar la cuenta; username público único y libre dentro de las normas.
- Datos personales privados inicialmente, con visibilidad configurable y edición por el propietario. Datos declarados, verificados y visibles son dimensiones distintas.
- Audiencia adulta; contenido sexual explícito consensuado admitido con acceso restringido, clasificación y controles correspondientes.
- El contenido explícito permitido puede aparecer en feeds de personas habilitadas que voluntariamente lo activen. No aparece por defecto ni mediante previews públicas no autorizadas.
- Visión global con ES/EN desde el inicio. La habilitación por país y categoría se valida antes de operar; traducción no equivale a disponibilidad universal.
- Suscripciones para mejorar capacidades; crear clubs/comunidades requiere una suscripción elegible. Participar puede ser gratuito.
- Verificación, suscripción, comprobación de edad y roles de moderación se representan por separado.
- Varias personas podrán moderar; número, turnos y guardia urgente todavía no definidos.
- Equipo de desarrollo y presupuesto pendientes. Puede avanzarse con desarrollo local y adaptadores de prueba sin inventar operación contratada.

## Especificación detallada

| Documento | Qué resuelve |
| --- | --- |
| [00 Decisiones y alcance](especificacion/00_DECISIONES_Y_ALCANCE.md) | Confirmado, propuesto y pendiente; alcance por etapa/mercado |
| [01 Funcionalidades](especificacion/01_FUNCIONALIDADES.md) | Campos, límites, estados, reglas y casos límite de cada área |
| [02 Pantallas y recorridos](especificacion/02_PANTALLAS_Y_RECORRIDOS.md) | Composición, navegación, cargas, errores, acceso, foco, ES/EN y journeys |
| [03 Diseño y movimiento](especificacion/03_DISENO_Y_MOVIMIENTO.md) | Tokens, componentes/estados, tipografía, motion, accesibilidad y microcopy |
| [04 Contenido y moderación](especificacion/04_CONTENIDO_Y_MODERACION.md) | Categorías, edad, consentimiento, revisión, retirada, roles y apelaciones |
| [05 Arquitectura hexagonal](especificacion/05_ARQUITECTURA_HEXAGONAL.md) | Módulos, puertos/adaptadores, sesión, eventos, medios y resiliencia |
| [06 Datos, contratos y permisos](especificacion/06_DATOS_CONTRATOS_Y_PERMISOS.md) | Entidades, restricciones, estados, matriz de acceso, HTTP y tiempo real |
| [07 Seguridad y validación](especificacion/07_SEGURIDAD_Y_VALIDACION.md) | Amenazas, sesiones, límites, pruebas críticas y evidencia |
| [08 Suscripciones y operación](especificacion/08_SUSCRIPCIONES_Y_OPERACION.md) | Derechos, clubs, checkout, degradación, proveedores, costes y runbooks |
| [09 Entregas y backlog](especificacion/09_ENTREGAS_Y_BACKLOG.md) | Épicas, dependencias, historias listas para desarrollar y gates |
| [10 Agentes y skills](especificacion/10_AGENTES_Y_SKILLS.md) | Instrucciones comunes, compatibilidad, selección y mantenimiento |
| [11 Trazabilidad Magic4rt4](especificacion/11_TRAZABILIDAD_MAGIC4RT4.md) | Qué existía, qué estaba incompleto y cómo evoluciona |

## Base funcional

Identidad y sesiones; perfil y datos reales privados; seguimiento y solicitudes; bloqueo/silencio; posts de texto/medios; borradores; comentarios y respuestas; likes; compartir/republicar/citar; menciones; encuestas; guardados/colecciones; Para ti/Siguiendo; búsqueda/temas; clubs/comunidades; mensajes y avisos; ajustes; reportes; moderación y apelación; suscripciones y derechos.

Vídeo/audio, clasificaciones adultas y capacidades comerciales se activan cuando su flujo completo está listo. Historias, directo, llamadas, grupos de chat, Studio y marketplace permanecen como expansión con especificación propia, conservando la visión original sin cargar la primera salida de funcionalidades aparentes.

## Experiencia y stack propuestos

Azul tinta, superficies claras, coral como acento y tema oscuro. Lectura cómoda, multimedia de proporción natural y respuesta táctil/teclado cuidada. Animaciones breves y con propósito, interrumpibles, con movimiento reducido. Navegación Atrás, scroll, foco y borradores conservan contexto. Cada pantalla incluye sus estados reales.

Next.js/React/TypeScript para web; ASP.NET Core .NET 10 LTS, EF Core/PostgreSQL, SignalR, objetos/CDN y worker para backend. Monolito modular con dominio independiente, casos de uso y puertos/adaptadores. Proveedores y versiones exactas se validan/pinan al implementar. El objetivo global se aborda con capacidad medida, no con una promesa de escala ya existente.

## Desarrollo con IA

[AGENTS.md](AGENTS.md) concentra las reglas de todos los agentes. CLAUDE.md, GEMINI.md, .github/copilot-instructions.md y la regla .cursor dirigen a esa fuente. El [catálogo de skills](.agents/SKILLS.md) contiene 10 skills locales revisadas, con workflows de BuzzUp para arquitectura, privacidad y readiness.

La carga automática depende del cliente. Los archivos y referencias están preparados para comprobarse en una sesión de cada herramienta; no se afirma que todos los modelos los descubran sin configuración. La [procedencia y hashes](.agents/skills-manifest.json) permiten revisar snapshots y actualizaciones.

## Primer incremento y secuencia

Primera vertical: **registro/perfil privado → publicar texto/imagen → feed → detalle → responder → seguir**, con permisos, reporte, ES/EN y estados recuperables. Continuar con descubrimiento, comunicación, suscripciones/clubs y capacidades multimedia/adultas según dependencias.

Los controles sensibles se construyen con adapters de prueba identificados; acceso adulto público, cobros y lanzamiento esperan sus condiciones operativas. Cada épica tiene criterios verificables. El calendario se fijará según equipo y recursos, sin equiparar una maqueta a un sistema terminado.

## Decisiones para cerrar durante el proyecto

Presupuesto y equipo; país del operador y mercados; proveedores que acepten el modelo real; categorías sintéticas/límites de violencia; pruebas de edad/consentimiento; retención; turnos y urgencias; precios/cuotas; opciones de reacción y gobierno fino de clubs. Estas decisiones están vinculadas a la función que afectan en el registro, para avanzar sin esconder supuestos.
