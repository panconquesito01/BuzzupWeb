# ADR 0001 Primera vertical social

Estado: implementada en desarrollo local. Fecha: 8 de diciembre de 2026.

Se mantiene Next.js/ASP.NET Core/PostgreSQL. La web usa mismo origen con proxy `/api`, cookies HttpOnly y tokens antiforgery renovados antes de mutaciones; no almacena tokens de autenticación en localStorage. Idioma y apariencia son cookies de preferencias, sin credenciales.

Cuatro proyectos establecen fronteras de la primera vertical. Domain no referencia ASP.NET/EF/Npgsql; Application declara puertos; Infrastructure implementa Identity y persistencia; API compone. Las áreas están separadas por namespaces/carpetas y se extraerán módulos al crecer sus necesidades, evitando doce scaffolds sin comportamiento.

Privacidad se aplica al proyectar campos en SQL, no ocultando campos ya enviados. Nombres reales son privados inicialmente. PostAudience.Followers se verifica con el vínculo actual. Contenido retirado se excluye de lecturas. Username, email, relaciones y clave de publicación tienen unicidad en PostgreSQL.

SWR administra consultas y separación de caché de cliente por identidad; Next no comparte respuestas privadas entre usuarios. Los diálogos usan Radix para foco/teclado, y CSS resuelve el movimiento de esta entrega. Motion se reserva hasta un caso que necesite sus capacidades; no se añade para un fade.

Confirmación de email usa archivos de desarrollo en un directorio ignorado. Production falla de forma explícita al inicio, hasta sustituir ese adaptador y completar la configuración de despliegue. No existe una excepción que permita publicar categorías restringidas sin acceso/garantías.

PostgreSQL real se utilizó en pruebas. Como Docker local devolvía errores 500, se inició un cluster portable limitado a loopback y a `.data/postgres`. Compose queda disponible como opción reproducible para máquinas con Docker operativo. No se modificaron servicios de PostgreSQL del sistema.

Limitaciones: sin archivos de usuario, bloqueos, garantía de edad/consentimiento, moderación operativa, cobro ni consumer outbox. Los formatos visuales de muestras CSS no representan una subida multimedia implementada. Los borradores son locales y no resuelven todavía sincronización entre dispositivos.
