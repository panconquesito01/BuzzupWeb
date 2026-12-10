# BuzzUp agentes de IA y skills

## Instrucciones comunes

[AGENTS.md](../AGENTS.md) es la fuente central para cualquier modelo/agente que trabaje en BuzzUp. Contiene decisiones del producto, forma de trabajar, arquitectura, privacidad, diseño y evidencia de validación. La documentación temática contiene el detalle; el archivo de instrucciones permanece corto y legible.

No existe una garantía de que cualquier modelo cargue automáticamente un nombre de archivo. El comportamiento depende del cliente/agente, permisos y configuración. Los agentes sin soporte nativo deben recibir AGENTS.md y leer las referencias necesarias como contexto. No declarar compatibilidad universal probada por haber creado archivos.

| Cliente/agente | Entrada preparada | Forma de uso |
| --- | --- | --- |
| Agentes que admiten AGENTS.md | AGENTS.md | Leer raíz y reglas específicas aplicables |
| Claude Code | CLAUDE.md | Importa AGENTS.md con sintaxis de importación |
| Gemini CLI | GEMINI.md | Importa AGENTS.md con referencia relativa |
| GitHub Copilot | .github/copilot-instructions.md | Solicita leer instrucciones raíz y catálogo |
| Clientes con reglas .cursor | .cursor/rules/buzzup.mdc | Regla siempre incluida que dirige a raíz |
| Otros modelos/herramientas | AGENTS.md y .agents/SKILLS.md | Adjuntar/leer explícitamente; comprobar contexto |

Los puntos de entrada están preparados, pero no se han abierto sesiones en todos esos clientes para certificar carga automática. Claude y Gemini documentan sus importaciones; GitHub documenta instrucciones de repositorio y AGENTS.md. [Claude](https://code.claude.com/docs/en/memory), [Gemini](https://geminicli.com/docs/cli/gemini-md/), [GitHub](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot).

## Selección de skills

Se revisaron fuentes, contenido, encaje y mantenimiento; popularidad fue una señal adicional. La selección base utiliza snapshots de OpenAI, Vercel, el plugin Anthropic ya instalado y skills locales existentes. Skills específicas de BuzzUp cubren fronteras que una guía genérica no conoce.

El [catálogo local](../.agents/SKILLS.md) explica cuándo usar cada una. La [skill React de Vercel](https://skills.sh/vercel-labs/agent-skills/vercel-react-best-practices) y [ASP.NET de OpenAI](https://skills.sh/openai/skills/aspnet-core) tienen fuente y adopción verificables en el directorio consultado; las cifras cambian y no son una garantía de corrección.

Áreas cubiertas: backend/hosting/Identity/EF/SignalR, fronteras hexagonales, React/Next.js, diseño visual, interacción, animación, revisión de motion, navegador, permisos/privacidad/confianza y preparación de releases. No se instalaron cientos de skills con instrucciones solapadas.

## Reglas para asistentes

1. Inspeccionar realidad del proyecto y decisiones antes de escribir.
2. Elegir las skills relacionadas con el cambio y cargar solo referencias necesarias.
3. Tratar propuestas como propuestas. Consultar cambios relevantes de producto, no volver a pedir decisiones ya confirmadas.
4. Mantener contratos, permisos y pruebas junto al cambio funcional.
5. Revisar proveedor/versiones actuales cuando una referencia esté fechada o no coincida con el repo.
6. No convertir mocks o capturas en afirmaciones de producto listo.
7. No usar datos privados o material íntimo real en prompts, fixtures o capturas.
8. Finalizar con comportamiento, evidencia observada y limitaciones concretas.

## Validación de integración

Validación estática: todos los puntos de entrada apuntan a archivos existentes; skill name/description válidos; rutas relativas de las skills propias existen; snapshots y hashes registrados. Validación de ejecución por cliente: abrir una sesión futura en la raíz de BuzzUp y comprobar contexto y selección con una tarea de ejemplo sin mutaciones externas.

Pruebas de comportamiento sugeridas: pedir un cambio de color no debe activar toda la suite de backend; pedir un endpoint privado debe activar permisos y arquitectura; un formulario de perfil no debe publicar nombres ocultos; un cambio de edad no acredita automáticamente una prueba; una tarea de planificación no despliega nada.

Las skills no se instalan globalmente ni garantizan disponibilidad automática en la sesión actual de otra herramienta. En un próximo turno abierto desde BuzzUp podrán descubrirse según el cliente, y siempre podrán leerse explícitamente. No hacen falta credenciales de producción para revisar o diseñar el sistema.
