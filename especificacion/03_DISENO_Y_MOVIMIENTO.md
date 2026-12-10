# BuzzUp sistema visual e interacción

Dirección implementada revisada el 8 de diciembre de 2026: equilibrio entre contenido visual y conversaciones, con azul eléctrico, acento amarillo y símbolo propio B/conversación/flecha. La marca tiene presencia en navegación, composición y microinteracción; el contenido conserva su personalidad. Los valores actuales y recursos están en el [sistema visual técnico](../docs/tecnica/SISTEMA_VISUAL.md). Aplicar [pantallas](02_PANTALLAS_Y_RECORRIDOS.md), sin reutilizar una tarjeta idéntica para cualquier tipo de información. Las variantes futuras de componentes de este documento siguen siendo requisitos, no funciones todas habilitadas.

## Tokens iniciales

| Grupo | Valores propuestos | Regla |
| --- | --- | --- |
| Color claro | Ink `#18243D`, Canvas `#F4F6FB`, Surface `#FFFFFF` | Texto y capas legibles |
| Marca | Azul `#3455F5`, amarillo `#FFE082` | Azul de acción y amarillo puntual; texto blanco en botón azul |
| Enlace/foco | Azul `#2948D4` claro; `#A7B8FF` oscuro | Foco visible y enlaces identificables sin depender solo de color |
| Oscuro | Base `#101522`, superficie `#191F30` | Definir contraste por token, no invertir filtros CSS |
| Texto | Sora en marca/títulos; Source Sans 3 en lectura | Fuentes locales, pesos limitados y fallback compatible |
| Tamaños | 12, 14, 16, 18, 22, 28, 36 px | 16 base de lectura; 12 solo metadatos secundarios accesibles |
| Espaciado | 4, 8, 12, 16, 24, 32, 48, 64 px | Ritmo consistente; acciones agrupadas por significado |
| Radios | 12 controles, 18 publicaciones, 24 overlays | Ajustar por función; no una tarjeta idéntica para todo |
| Capas | base 0, sticky 10, popover 30, modal 40, toast 50 | Escala documentada; evitar z-index arbitrarios |

Definir tokens semánticos para texto principal/secundario, borde, hover, seleccionado, error, éxito y aviso en ambos temas. La revisión de contraste decide el valor final. Un toast no debe tapar el control de cierre de una alerta más importante.

## Componentes y estados

| Componente | Variantes necesarias | Detalles de aceptación |
| --- | --- | --- |
| Botón | principal, secundario, texto, destructivo, icono | default/hover/pressed/focus/loading/disabled; nombre accesible; no cambio de ancho al cargar |
| Campo | texto, email, contraseña, búsqueda, textarea | label, ayuda, error, readonly y disabled distintos; autocompletado apropiado |
| Navegación | desktop, rail, móvil | ruta activa semántica; contador no cambia posición del icono |
| Post | texto, álbum, vídeo, audio, encuesta, cita | autor/fecha/audiencia; permisos; original inaccesible; contenido sensible |
| Avatar | imagen, iniciales y cuenta retirada | Tamaños coherentes; no alt redundante si el nombre está al lado |
| Menú | acción, selección, destructiva | flechas, Escape, foco y anclaje; cierre al navegar |
| Diálogo | confirmación, editor, reporte, visor | título y descripción, foco inicial, Escape según riesgo y retorno de foco |
| Toast | éxito, error recuperable, progreso | no reemplaza error del campo; anuncio respetuoso; tiempo suficiente para actuar |
| Badge | plan, identidad, rol, estado | texto/tooltip que explique significado; no un único check ambiguo |
| Skeleton | feed, perfil, media | proporción real y alternativa sin movimiento |
| Tabla operativa | reportes, planes, administración | selección, orden, vacío, error y versión; scroll horizontal accesible |

Las primitivas accesibles pueden venir de una biblioteca revisada; se adapta la apariencia a los tokens. No construir menús/dialogs con divs sin semántica ni introducir una biblioteca adicional para cada componente.

## Movimiento con propósito

| Token/uso | Valor inicial | Intención |
| --- | --- | --- |
| `duration-press` | 120 ms | Acusar pulsación |
| `duration-fast` | 160 ms | Menu, hover y feedback leve |
| `duration-state` | 200 ms | Reacción/guardado y cambio localizado |
| `duration-panel` | 260 ms | Abrir/cerrar capa con continuidad |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Respuesta inmediata de entrada/salida |
| `ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Reposicionamiento deliberado |

Usar CSS para color, opacity y transform simples. Motion solo donde haya salida, gestos o geometría compartida. Las duraciones son propuestas del sistema, no medidas obtenidas. Evitar `transition: all`, animar grandes layouts o añadir blur dinámico sobre listas.

Hover: solo con `hover: hover` y `pointer: fine`; nunca esconder la única acción en un dispositivo táctil. Press no reduce objetivos clicables. Las animaciones pueden interrumpirse y partir del estado actual, sin acumulación de eventos.

Abrir un post usa continuidad si existe una miniatura compatible; acceso directo usa entrada simple. Una transición no descarga el medio original antes de autorizarlo. El editor y el foco están disponibles inmediatamente; la acción de teclado no espera a la animación.

Reducir movimiento elimina parallax, springs amplios, desplazamientos decorativos y skeleton animado. Mantiene estados claros e instantáneos. No desplazar ventanas por un toast, reproducir vídeos con sonido por defecto ni animar permanentemente el feed.

## Accesibilidad verificable

Objetivo WCAG 2.2 AA. Controles táctiles de 44×44 px como objetivo de diseño, con revisión de los criterios y excepciones de tamaño mínimo; no confundir el objetivo de 44 px con el mínimo normativo de todos los casos. Foco visible, no oculto por barras sticky, navegación consistente, errores asociados y estado anunciado sin interrumpir la lectura. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

En texto normal verificar contraste de al menos 4.5:1 y 3:1 para texto grande según definición de WCAG; controles no textuales/foco requieren su evaluación específica. Medios admiten texto alternativo; los controles de vídeo/audio tienen teclado y etiquetas; contenidos temporales no serán la única forma de acceder a información esencial.

Probar zoom 200 %, reflow a 320 CSS px, preferencia de contraste/movimiento, modo oscuro, lector de pantalla y teclado. Un contenido adulto puede necesitar una advertencia textual y nombre accesible que no describa explícitamente el medio antes de aceptar verlo.

## Microcopy ES y EN

| Situación | ES | EN |
| --- | --- | --- |
| Publicación confirmada | Publicación compartida | Post shared |
| Revisión previa | Tu publicación está pendiente de revisión | Your post is waiting for review |
| Guardado recuperable | No pudimos guardar el cambio. Reintentar | We couldn't save the change. Retry |
| Sesión expirada | Vuelve a entrar para continuar | Sign in again to continue |
| Original restringido | Esta publicación no está disponible | This post isn't available |
| Acceso sensible | Este contenido requiere acceso para adultos | This content requires adult access |
| Sin seguidos | Sigue a personas para ver sus publicaciones aquí | Follow people to see their posts here |
| Conflicto | Hay una versión más reciente. Revisar cambios | A newer version is available. Review changes |

Usar verbos que describen resultado, sin términos como webhook o idempotencia en la interfaz social. Copiar código de caso para soporte solo donde ayude. Los errores no muestran excepciones ni culpan al usuario.

## Revisión visual y pruebas de componentes

Catálogo de componentes con estados reales y datos de muestra identificados. Revisar en 360, 390, 768, 1 024, 1 440 y 1 920 px como muestras, más reflow. Incluir nombres largos, texto vacío/largo, emojis, combinaciones de medios, falla de imagen y permisos revocados.

Una captura bonita del feed no cierra el diseño: revisar editor, ajustes, diálogos, errores, moderación, cambios de plan y móvil con teclado. Comparar un recorrido completo y corregir jerarquía/espaciado antes de añadir efectos. Los gráficos de muestra no afirman actividad o verificación de usuarios reales.
