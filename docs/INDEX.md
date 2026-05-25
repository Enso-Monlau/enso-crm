# ensō CRM — Índice de documentación

## Técnica
Documentación para desarrolladores y handoff técnico.

| Documento | Descripción |
|---|---|
| [technical/ARCHITECTURE.md](technical/ARCHITECTURE.md) | Stack, Inertia, WebSockets, RBAC, flujos técnicos (21 secciones) |
| [technical/DATABASE.md](technical/DATABASE.md) | Schema completo de PostgreSQL con todas las tablas y relaciones |
| [technical/ROUTING.md](technical/ROUTING.md) | Todos los endpoints: Inertia + API JSON, middleware |
| [technical/EVENTS.md](technical/EVENTS.md) | 6 canales WebSocket, 8 eventos broadcast, payloads, matriz de notificaciones |
| [technical/ROLES_PERMISSIONS.md](technical/ROLES_PERMISSIONS.md) | RBAC: roles, slugs, middleware, diferencias entre roles |
| [technical/GAME_PLAY_FLOW.md](technical/GAME_PLAY_FLOW.md) | Motor de juegos: Play.tsx, registry, contrato de componente |
| [technical/N8N.md](technical/N8N.md) | Automatización de emails de activación vía n8n |

## Funcional
Documentación de negocio y flujos de usuario.

| Documento | Descripción |
|---|---|
| [functional/FLOWS.md](functional/FLOWS.md) | Todos los flujos por rol: auth, juegos, chat, citas, referrals, informes, admin |
| [functional/SOP_GUIDE.md](functional/SOP_GUIDE.md) | Guía de uso para el equipo de orientación (sin requisitos técnicos) |
| [functional/TUTOR_FLOW.md](functional/TUTOR_FLOW.md) | Flujo del tutor legal en detalle |
| [functional/CONTEXT.md](functional/CONTEXT.md) | Contexto funcional y técnico completo del sistema |

## Diagramas
| Carpeta | Contenido |
|---|---|
| [figures/](figures/) | Diagramas Mermaid (ERD, flujos, arquitectura) — para la memoria académica |

## Proyecto / Académico
| Documento | Descripción |
|---|---|
| [MEMORY.md](MEMORY.md) | Guía de la memoria técnica (estructura del informe académico) |
| [Organization.md](Organization.md) | Metodología de organización del proyecto |

## Presentaciones
| Documento | Descripción |
|---|---|
| [presentation/20min_presentation.md](presentation/20min_presentation.md) | Guión completo de la presentación técnica (20 min, 5 oradores, demo, timing, checklist) |
| [presentation/guion_diapositivas.md](presentation/guion_diapositivas.md) | Contenido visual slide a slide: figuras, capturas, layouts, textos en pantalla |
| [presentation/20min_presentation_questions.md](presentation/20min_presentation_questions.md) | Preguntas posibles del tribunal con respuestas preparadas |
| [presentation/sop_presentation.md](presentation/sop_presentation.md) | Guión de demo para la presentación al equipo SOP |
| [presentation/guion_demo.md](presentation/guion_demo.md) | Lista de 12 vídeos a grabar para demo y backup, con prioridad para la presentación técnica |
| [presentation/figures/](presentation/figures/) | Figuras Mermaid para la presentación (8 diagramas) |

## Histórico
Documentos de análisis preliminar y estado de implementación. Ya no reflejan el estado actual.

| Documento | Descripción |
|---|---|
| [historic/DB_GAPS.md](historic/DB_GAPS.md) | Gaps de BD identificados durante el desarrollo |
| [historic/FRONTEND_GAPS.md](historic/FRONTEND_GAPS.md) | Estado de implementación del front-end (análisis inicial) |
| [historic/Analisis_ENSO.txt](historic/Analisis_ENSO.txt) | Análisis general del proyecto (fase inicial) |
| [historic/init.sql](historic/init.sql) | Script SQL de inicialización (sustituido por migraciones) |
