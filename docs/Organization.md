# Metodología de organización del proyecto — ensō CRM

> Este documento describe cómo se ha organizado el trabajo durante el desarrollo de ensō: qué herramientas se usaron, cómo se gestionaron las ramas y tareas, y qué metodología de documentación se aplicó.

---

## 1. Gestión de tareas e issues — Linear

**Linear** es la herramienta principal de seguimiento de tareas del equipo. Cada unidad de trabajo (feature, fix, mejora) se crea como un **issue** en Linear y tiene:

- Un identificador único (`ENS-XX`)
- Un título descriptivo
- Una rama de git asociada con el formato `ens-XX` (minúsculas)

### Convención de ramas

```
main                    ← rama estable y desplegable
  └── ens-38            ← feature branch del issue ENS-38
  └── ens-42            ← feature branch del issue ENS-42
```

Las ramas siguen la convención `ens-{número-de-issue}`. Una vez completado el trabajo y revisado el PR, la rama se fusiona en `main`.

### Flujo de trabajo

```
1. Crear issue en Linear
2. Crear rama local: git checkout -b ens-XX
3. Desarrollar y hacer commits en la rama
4. Abrir PR (o merge directo a main si es trabajo en solitario)
5. Cerrar el issue en Linear al mergear
```

---

## 2. Documentación de producto — Notion

**Notion** es la herramienta central para la documentación de producto, planificación y comunicación del equipo. En Notion se almacena:

- Documentación funcional del producto (qué hace cada módulo, casos de uso)
- Planning de sprints y retrospectivas
- Decisiones de diseño y UX
- Notas de reuniones
- Guías de onboarding para nuevos miembros

La documentación técnica (arquitectura, código, endpoints) vive en `/docs/` del repositorio, no en Notion. Esta separación evita duplicidades: Notion para el "qué y por qué", `/docs/` para el "cómo".

---

## 3. Documentación técnica continua — SDD con Claude (MCP-Docs)

Durante el desarrollo de ensō se aplicó una metodología de **documentación técnica asistida por IA** que podríamos denominar **SDD evolutivo** (Software Design Document), aunque no fue planificada explícitamente: emergió de forma natural al usar Claude Code como asistente de desarrollo.

### Qué es un SDD (Software Design Document)

Un SDD es un documento formal que describe la arquitectura, los módulos, los flujos de datos y las decisiones técnicas de un sistema. Tradicionalmente se redacta antes de empezar a programar y se convierte en un documento estático que envejece rápidamente.

**En ensō, el SDD es vivo**: la carpeta `/docs/` actúa como el documento de diseño del sistema, actualizado de forma continua a lo largo del desarrollo.

### Cómo funciona el enfoque MCP-Docs

**MCP** (Model Context Protocol) es el protocolo que permite a Claude Code acceder directamente al código y archivos del proyecto. Esto hace posible que Claude:

1. **Lea el estado real del código**: rutas, controladores, modelos, componentes React.
2. **Detecte discrepancias**: identifica qué existe en el código pero no está documentado, y viceversa.
3. **Actualice la documentación**: reescribe o extiende los archivos en `/docs/` para reflejar la realidad actual.
4. **Actúe como arquitecto embebido**: propone convenciones, detecta inconsistencias y mantiene la coherencia entre módulos.

### Por qué es valioso

| Documentación tradicional | SDD con Claude (MCP-Docs) |
|---|---|
| Se escribe una vez, envejece | Se actualiza con el código |
| Requiere disciplina del equipo | Claude lo hace automáticamente |
| Difícil de mantener en proyectos rápidos | Escalable a cualquier ritmo |
| Solo útil como referencia estática | Sirve como contexto activo en cada sesión |

### Archivos que componen el SDD de ensō

```
docs/
├── ARCHITECTURE.md     ← Decisiones técnicas, flujos, convenciones
├── MEMORY.md           ← Guía de la memoria académica
├── ROLES.md            ← Fuente de verdad del RBAC
├── Organization.md     ← Este archivo
└── internal/
    ├── Context.md      ← Contexto funcional completo
    ├── ROUTING.md      ← Referencia de controladores y endpoints
    ├── GAME_PLAY_FLOW.md ← Motor de juegos
    ├── FAMILY_FLOW.md   ← Flujo del familiar legal
    ├── DB_GAPS.md      ← Gaps de BD (histórico)
    ├── FRONTEND_GAPS.md ← Estado del front-end (histórico)
    └── n8n_guide.md    ← Configuración de n8n
```

### Cómo usar este sistema en futuras sesiones

Al iniciar una sesión de desarrollo con Claude:

1. Claude lee los documentos de `/docs/` para reconstruir el contexto del sistema.
2. El equipo describe lo que quiere hacer o preguntar.
3. Claude trabaja con el código real y los documentos como fuente de verdad.
4. Al finalizar, Claude actualiza la documentación si ha habido cambios relevantes.

Este flujo convierte a Claude en un **colega técnico con memoria persistente** del proyecto, sin necesidad de re-explicar la arquitectura en cada sesión.

---

## 4. Resumen de herramientas

| Herramienta | Uso | Quién la usa |
|---|---|---|
| **Linear** | Gestión de tareas, issues, ramas de git | Todo el equipo |
| **Notion** | Documentación de producto, planning | Todo el equipo |
| **Claude Code** | Desarrollo asistido + documentación técnica (MCP-Docs) | Equipo técnico |
| **GitHub** | Control de versiones, PRs, historial de cambios | Todo el equipo |
| **Docker** | Infraestructura local reproducible | Equipo técnico |
| **n8n** | Automatización de emails de activación | Infraestructura |
