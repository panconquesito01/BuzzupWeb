# Descubrimiento, comentarios e idiomas

Incremento local del 12 de diciembre de 2026. No activa despliegue público ni controles pendientes de moderación.

## Fronteras y almacenamiento

`ContentLabels` en Domain normaliza categorías NFKC/minúsculas/espacios a guion y valida 2–40 caracteres, Unicode, números y separadores. Extrae hasta veinte hashtags distintos de hasta cincuenta caracteres. `PostTag` relaciona publicación y etiqueta con clave compuesta e índice de etiqueta. `Post.GifId` guarda una referencia de catálogo, nunca una URL externa arbitraria. Application valida GIF/archivos/Reel excluyentes y mantiene idempotencia y validación del proveedor. La misma escritura de publicación guarda sus etiquetas y outbox.

`IDiscoveryReader` define contratos públicos. `DiscoveryReader` agrupa consultas PostgreSQL; las proyecciones de perfil se reutilizan desde SocialStore y los comentarios desde CommentProjection. Endpoints solo adaptan HTTP. No se expone IQueryable fuera de Infrastructure.

Migración `20261213035823_SocialDiscoveryAndHashtags`: columna nullable GifId y tabla PostTags. Indexa etiquetas de publicaciones existentes sin reescribir texto ni audiencia. PostgreSQL17 utiliza NFKC y la colación integrada `pg_c_utf8` para que la clasificación Unicode no dependa de la configuración regional del equipo; los textos nuevos usan el extractor de Domain. Para textos históricos con más de veinte etiquetas se conservan hasta veinte en orden alfabético. No se elimina información personal ni se cambia visibilidad. Development aplica migraciones en el arranque habitual; revisar y respaldar antes de operar públicamente.

## Lecturas y ranking

- `GET /api/v1/discovery/trending`: hasta 10 categorías,10 hashtags y20 GIF; ventana de 24 horas UTC. Orden autores distintos descendente, usos/publicaciones descendente y nombre/ID estable. Son consultas en vivo, no una instantánea transaccional entre listas.
- `GET /discovery/categories?query=&offset=`: directorio de categorías con publicaciones públicas disponibles;30 por página y nextOffset. Incluye actividad antigua; no es el ranking de 24 horas.
- `GET /discovery/hashtags?query=`: prefijo de etiqueta, máximo 10 de las últimas 24 horas.
- `GET /discovery/people?query=`: usernames públicos, máximo20; proyección respeta nombre real/datos opcionales ocultos.
- `GET /comments/{id}?postId=`: enlace directo, verifica publicación exacta y acceso vigente. Devuelve una proyección filtrada; el cliente incluye post/viewer en la clave de caché. Puede resolver comentarios posteriores a la primera página.

El prefijo común es `/api/v1`. Tendencias excluyen Withdrawn, IsSample, audiencia Followers y categoría restringida. Categorías excluyen anuncios de cambio de foto; hashtags y GIF solo incluyen fuentes elegibles. Los GIF cuentan publicaciones y comentarios no eliminados cuyo post continúa público. Una publicación idempotente no aumenta usos. Retirar una fuente la excluye de futuras consultas; las copias ya publicadas de un ID de proveedor conservan su propia fuente. No se publica una lista de personas que usaron un GIF. Ranking inicial sin vistas, bots detector ni garantía antimanipulación; priorizar autores reduce repetición, no prueba autenticidad.

La búsqueda de feed con `#etiqueta` consulta PostTags por igualdad, no substring. Las demás búsquedas conservan texto/username. Las categorías privadas nunca se descubren por el directorio; escribir manualmente el mismo nombre no revela su existencia previa.

## Frontend y navegación

DiscoveryPanel muestra ranking/directorio, incluyendo alternativa móvil; CategoryPicker usa datalist accesible para seleccionar o crear al publicar. HashtagEditor conserva caret y admite flechas/Enter/Escape; HashtagText genera enlaces escapados. PopularGifs consulta exclusivamente el endpoint interno; CatalogGif recupera la vista del proveedor por ID. Buscar GIF requiere término; no se usa `/gifs/trending` de GIPHY. El endpoint externo search se mantiene separado de la popularidad interna. GIPHY recibe búsquedas/solicitudes de medios, no los datos privados de registro.

Los borradores conservan categoría y GifId por cuenta. La selección de catálogo desactiva archivos/Reel y no finge un permiso de descarga. Las sugerencias y tendencias se revalidan; errores muestran reintento y el estado vacío no fabrica popularidad.

Comentario: reacción con texto/estado y contador, responder con foco, compartir con permalink y opciones propias en menú. Editar/eliminar cierran el menú. Las respuestas siguen limitadas por las reglas de hilo existentes. Reels escucha rueda en document solo mientras su workspace está visible; excluye conversación, formularios, navegación, overlays y fullscreen. La conversación conserva scroll independiente y solo un vídeo principal activo.

## Localización y procedencia

Locales UI: es/en/pt/fr/de/ru/zh/ja (chino simplificado). `lib/i18n/locales.ts` es la lista única, `messages.ts` resuelve textos y parámetros y seis catálogos JSON contienen traducciones estáticas UTF-8. Se ampliaron las bifurcaciones ES/EN; no hay un servicio de traducción en tiempo de ejecución ni se envía contenido de usuarios a un traductor. Los catálogos se generaron inicialmente con traducción automática de etiquetas públicas, usando un endpoint público de Google Translate; las acciones principales se revisaron manualmente. Esto no constituye revisión lingüística nativa ni un contrato de traducción para producción. Mantener nombres propios, placeholders, accesibilidad y revisar contexto antes del lanzamiento.

`npm run i18n:check` valida cobertura de mensajes públicos y preservación de parámetros en todos los catálogos. Para añadir texto usar message/formatMessage o el diccionario común y actualizar los seis JSON; no volver a bifurcar `en ? texto : texto`. El contenido de usuarios no pasa por estas funciones. Los 18 borradores legales y ambos correos cubren los ocho locales sin fallback ES/EN. Los recibos conservan el idioma de la versión legal mostrada. La preferencia de perfil admite los ocho códigos; la cookie opcional solo persiste con consentimiento funcional.

El control SelectField incorpora @radix-ui/react-select 2.4.4 para selección accesible; no se incorporó clasificación automática. Las categorías se crean por uso; una taxonomía moderada, fusión de sinónimos, traducción de contenido y tendencias de imágenes reutilizables quedan pendientes.

## Evidencia

Pruebas PostgreSQL sintéticas cubren filtros de privacidad, idempotencia, ranking de 24 horas, autores distintos, paginación, Unicode, permisos del permalink, límites de categorías, migración sobre texto previo y locales de registro/perfil. Chromium CLI comprobó creación/búsqueda de categoría, hashtags de teclado y enlaces, perfil ajeno ocultando nombre real, acciones de comentarios, enlace después de 50 comentarios, rueda fuera del vídeo, seis idiomas, persistencia consentida y320 px. Publicación y reutilización reales de GIF en la base aislada contabilizaron dos usos y cero consultas de tendencias externas. Ver `.agents/validation-report.json` para resultados finales y límites; no equivale a validar todos los navegadores o dispositivos físicos.

Referencia de la migración: [colaciones integradas de PostgreSQL17](https://www.postgresql.org/docs/17/collation.html), incluida la clasificación Unicode de `pg_c_utf8`.

## Traducciones legales, correo y navegación

`content/legal/catalog.json` contiene 18 documentos y 142 objetos localizados; `content/email/catalog.json`, confirm/reset con 11 campos por acción y locale. Se generaron traducciones iniciales de estos textos públicos con Google Translate tras autorización explícita del usuario; nombres/correos del responsable se protegieron. Se corrigieron residuos ingleses y marcadores. No se enviaron datos de cuentas ni credenciales. No existe dependencia del traductor durante la ejecución. Las traducciones y el contenido legal siguen sujetos a revisión jurídica y lingüística antes de operar públicamente.

La versión `2026-12-12.2-draft` conserva la trazabilidad y requiere nueva aceptación cuando corresponda. SupportedLocales centraliza los ocho códigos en Domain. Los recibos guardan el idioma realmente mostrado; confirmación/reenvío/recuperación encolan el locale solicitado.

SitePreferences controla las vistas, título y enlace de salto. LocalizedLink y use-localized-router conservan `?lang=` en navegación interna, búsqueda e historial. proxy.ts valida el parámetro y transmite un encabezado interno al renderizado del servidor; descarta un encabezado externo homónimo. serverPreferences prioriza ese valor explícito sobre la cookie. Las URLs de cuenta conservan lang al retirar tokens después de éxito. Rechazar cookies funcionales no impide navegar/recargar en el idioma explícito de la URL; solo evita recordarlo mediante cookie. No traducir contenido de usuarios ni agregar lang a endpoints API/URLs multimedia.

`npm run i18n:check` verifica mensajes/parámetros, cobertura legal/email, marcadores sin resolver y textos JSX/desplegables nativos. No sustituye revisión contextual ni certifica calidad lingüística.
