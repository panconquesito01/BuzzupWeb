# Sistema visual de BuzzUp

Revisión implementada: 8 de diciembre de 2026. Dirección elegida por el propietario: equilibrio entre contenido visual y conversaciones. Esta identidad fue creada dentro del proyecto; no se afirma registro de marca ni exclusividad legal.

## Marca

El símbolo combina una B, una cola de conversación y una flecha ascendente. El azul identifica acciones; la flecha amarilla aporta el acento de crecimiento. No se usa el icono genérico de viento como logo.

- Símbolo vectorial: [`buzzup-symbol.svg`](../../apps/web/public/brand/buzzup-symbol.svg). Se utiliza en cabecera, favicon, panel de bienvenida y pie.
- Composición de marca: [`buzzup-wordmark.svg`](../../apps/web/public/brand/buzzup-wordmark.svg). El símbolo no necesita fuentes; la palabra usa texto editable con Sora y fallback Arial.
- Wordmark vivo de la aplicación: componente `Brand` en `ui.tsx`, con Sora local y contraste adaptado al tema.

Mantener la proporción del símbolo, una zona libre mínima de un cuarto de su ancho y tamaño visible recomendado desde 24 px. No estirar ni recolorear sus partes arbitrariamente. Para una entrega gráfica con letras convertidas a trazados se deberá exportar el wordmark con la fuente instalada; no presentar el SVG con texto como un archivo de contornos.

## Paleta

| Uso | Claro | Oscuro |
| --- | --- | --- |
| Acción principal | `#3455F5` con texto blanco | Mismo azul en botones primarios |
| Enlaces/acento legible | `#2948D4` | `#A7B8FF` |
| Fondo | `#F4F6FB` | `#101522` |
| Superficie | `#FFFFFF` | `#191F30` |
| Texto principal | `#18243D` | `#EEF2FF` |
| Texto secundario | `#626F85` | `#A4B0CA` |
| Divisor | `#E3E8F1` | `#30394F` |
| Selección suave | `#EAF0FF` | `#263559` |
| Acento de marca | `#FFE082` | `#FFE082` |

Amarillo no se usa para texto sobre blanco. Los colores de tema/avatares acompañan el contenido; no inventan insignias ni actividad. El estado de Me gusta se identifica además por relleno, contador y `aria-pressed`; el color no es la única señal. Los nombres heredados `--coral`/`--coral-soft` son alias de compatibilidad de formularios; las nuevas reglas usan `--accent`.

## Tipografía y composición

Sora para marca/títulos y Source Sans 3 para lectura/controles, ambas alojadas localmente. Texto de publicación 17 px en escritorio, 16 px en móvil; títulos de feed 20–26 px. No reservar un hero de marketing grande antes de acceder al feed.

Desde 1220 px: navegación de 184 px, columna de contenido flexible y contexto de 296 px, separación de 28 px y ancho exterior máximo de 1440 px. La navegación se convierte en rail a anchuras intermedias; desde menos de 980 px se retira la columna contextual. Por debajo de 640 px se usa navegación inferior y una sola columna. Los textos siguen ajustándose sin depender solo de esos cortes.

La vista cómoda da 330 px a las ilustraciones de escritorio; la compacta 210 px. En móvil cómoda usa 260 px. Son muestras CSS, no una política de recorte de futuros archivos subidos. Las publicaciones visuales muestran la ilustración antes de su texto; las conversaciones sin imagen mantienen la lectura directa.

## Movimiento

| Situación | Propiedades | Tiempo / curva |
| --- | --- | --- |
| Pulsación | transform | 120 ms, `--ease` |
| Hover/color | background-color, color | 160 ms, ease; transform de hover solo con puntero fino |
| Selección de feed | transform del indicador | 220 ms, `--ease` |
| Diálogo escritorio | opacity, transform | Entrada 240 ms; salida 160 ms, `--ease` |
| Diálogo móvil | opacity, translateY | Entrada 260 ms, `--ease-drawer`; salida 180 ms |
| Aviso | opacity, transform | 160–200 ms, `--ease` |

`--ease = cubic-bezier(0.23, 1, 0.32, 1)`; `--ease-drawer = cubic-bezier(0.32, 0.72, 0, 1)`. Las entradas y salidas siguen el mismo recorrido. No se anima continuamente el feed ni se retrasan las acciones para esperar un efecto. Reducir movimiento elimina animaciones y scroll suave. Los diálogos activados por teclado se resuelven sin transición. La elección se fija al abrirlos: cambiar de puntero a teclado durante Escape no cancela la salida. Se mantiene una sola ventana activa; al sustituir la conversación por el acceso no se apilan trampas de foco.

La respuesta optimista es parte de la fluidez, independiente de la animación. Debe conservar reversión, bloqueo de duplicados y reconciliación con el servidor. No sustituirlo por una animación que aparente confirmar una escritura fallida.

## Revisión

Verificar claro/oscuro, ES/EN, teclado, reducir movimiento, errores de red y anchos de 320, 390, 768, 1024, 1440 y 1920 px. Las capturas sirven para inspección humana: no equivalen a medir FPS, rendimiento en dispositivos reales ni cumplimiento completo de WCAG. Mantener estados de error/vacío y evitar que barras fijas impidan llegar al último control.

## Selecciones y editor de publicación

SelectField comparte Trigger/Portal/Content/Item de Radix Select 2.4.4: tokens claro/oscuro, indicador de selección, foco visible, teclado, typeahead y límites del viewport. El portal usa z-index 140 y Escape cierra primero la lista. Se utiliza en idioma superior, audiencia, idioma de perfil, tema/idioma/densidad de configuración. CategoryPicker es un combobox editable con lista propia y creación al publicar. No usar select/datalist nativos visibles.

Sheet permite layout compose: 940 px de ancho máximo, área de contenido desplazable y pie fijo para errores/acción. En móvil ocupa el ancho disponible y 94dvh con safe area; se verificaron 320×760, 768×900 y 1440×600. No aplicar estilos de input visible a `.sr-only`, pues puede crear desplazamiento lateral al enfocar el adjunto oculto.

## Confirmaciones de aplicación (2026-12-13)

ConfirmActionDialog reutiliza Sheet/Radix con role alertdialog, título/descripción enlazados, capa 2, foco inicial en Cancelar, acción destructiva con tokens danger y estado pendiente. Un ref impide envíos duplicados antes del siguiente render. En error, mantiene diálogo/publicación y presenta errorText localizado para reintentar; cerrar/confirmar pendientes se bloquean, incluido el botón X.

PostCard abre esta confirmación en todos sus contextos. El menú enfoca su activador antes de abrirla para restaurar el foco al cancelar. Las dos llamadas nativas anteriores en SocialApp y SocialPost se retiraron; los callbacks asíncronos propagan errores de la API al diálogo. Tras éxito se actualizan listas/tendencias, se cierra el visor cuando corresponde y Conversation mantiene un estado de éxito si se muestra fuera de una ventana. La operación DELETE, CSRF, autoría e idempotencia del backend existente no cambian.

ESLint no-alert está configurado como error para los archivos web; npm run lint rechaza llamadas directas, window/globalThis y variantes estáticas de alert/confirm/prompt. npm run test:ui-dialogs comprueba siete formas prohibidas y permite un manejador local llamado confirm, como el de verificación de correo. No se sustituyen funciones globales en tiempo de ejecución ni se silencian diálogos. La regla detecta los usos conocidos estáticos, no es un detector de todo código dinámico posible.

Validación enfocada con Chromium y respuestas API sintéticas: cancelación por Enter/Escape/exterior sin DELETE, foco seguro, 503 sin retirada, reintento y triple clic con una petición efectiva, cierre bloqueado durante espera, retirada desde feed/perfil/visor y ES/EN/escritorio/móvil oscuro sin eventos de diálogo nativo. No se reejecutó la suite del backend porque no cambió; estos casos comprueban la interfaz y su contrato mediante fixtures.

## Configuración y adaptación multimedia (2026-12-15)

SettingsPage compone estado de sesión y secciones a partir de useSearchParams. SettingsNavigation contiene títulos/descripciones localizados y una búsqueda local sobre ese catálogo: minúsculas por idioma, normalización NFD y eliminación de marcas combinadas. Usa enlaces reales con section y locale, aria-current, navegación de historial y comportamiento responsive; no indexa valores personales. SettingsPrivacy, SettingsAppearance, SettingsAccount y SettingsAgreements poseen sus responsabilidades. La sección account conserva su identificador histórico aunque su título sea Seguridad y acceso.

Privacidad usa bloqueo por ref, valor controlado de account y error separado del éxito; solo actualiza account tras PUT correcto y revalida cuenta/proyecciones. La apariencia consume el tema global para evitar duplicar estado; useSyncExternalStore refleja consentimiento funcional sin desajuste de hidratación. Tema/idioma aplican en la visita actual; la densidad del feed se recuerda para nuevas cargas mediante la cookie funcional existente. El panel de seguridad se desmonta al salir, conservando la eliminación de secretos temporales. No cambian proveedores, permisos ni endpoints. El perfil mantiene el guardado explícito y descarta cambios sin guardar al salir, como antes.

Acuerdos carga receipts al entrar y presenta carga/error/reintento/vacío. La fecha e idioma están visibles; la huella completa se muestra bajo details para reducir ruido visual. Cada mutación mantiene mensajes localizados. Estilos de configuración separados de perfiles, sin introducir librerías.

MediaGallery usa las dimensiones validadas del archivo para calcular el ancho de un adjunto individual: min(100%, límite de altura × ancho/alto), con límite min(70svh,640px). Comentarios usan min(40svh,300px). El marco de la publicación es transparente alrededor del archivo; el borde sigue el adjunto y desaparecen las bandas laterales artificiales. Las galerías múltiples usan ahora InlinePhotoCarousel, según NOTIFICACIONES_Y_NAVEGACION.md. VideoPlayer declara width/height para reservar proporción antes de cargar metadatos. Las reglas quedan fuera de media-stage/reels y no modifican reproducción, controles, acceso o descargas. GIF de catálogo mantiene su tamaño natural y el límite previo; puede ocupar menos ancho que un adjunto escalado.

Verificación en Chromium con API/GIPHY sintéticos interceptados: búsquedas, escritura fallida/correcta y recarga, historial, perfil, tema/idioma, seguridad y móvil 320/390. Nueve combinaciones de foto/vídeo/GIF en vertical/cuadrado/horizontal conservaron proporciones; galería mixta y visor comprobados. Backend sin cambios; no se reejecutó la suite de PostgreSQL por cambios de UI.


### Notificaciones en tiempo real y desplazamiento (2026-12-15)

El panel de notificaciones usa layout notifications y notifications.css: cabecera y filtros fijos, estado de conexión localizado, lectura pendiente y botones de anchura estable, una sola zona de scroll. SelectField mantiene viewport de altura estable y scrollbar visible; se eliminan flechas automáticas que alteraban su altura al desplazarse.
