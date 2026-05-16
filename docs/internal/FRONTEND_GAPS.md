# Análisis de gaps — Front-end faltante

Este documento recoge las páginas y componentes que **faltan o están incompletos** en el front-end actual, cruzando el análisis funcional del proyecto con las páginas Inertia existentes.

---

## 1. Páginas WIP (archivos existen pero no son páginas Inertia)

~~Los siguientes archivos en `resources/js/Pages/Shared/` solo exportan un componente interno (`GameListItem`) y **no tienen default export como página Inertia**.~~

✅ **Resuelto** — Los tres archivos han sido convertidos a páginas Inertia reales:

| Archivo | Estado | Props principales |
| --- | --- | --- |
| `Shared/Exercises.tsx` | ✅ Implementado | `games: GameData[], pagination, filters: { search?, domain? }` |
| `Shared/Collections.tsx` | ✅ Implementado | `collections: CollectionListItem[], pagination, filters, canCreate: boolean` |
| `Shared/CollectionEdit.tsx` | ✅ Implementado | `collection: CollectionEditData, backUrl: string` |

---

## 2. Páginas completamente ausentes

### 2.1 Módulo de alumno — Juegos

✅ **Resuelto** — El reproductor de juegos se ha integrado directamente en `Alumn/Dashboard.tsx` (sin páginas separadas). Al hacer clic en un juego pendiente se abre un overlay de pantalla completa con un `<iframe>` que carga el juego. Al terminar, el juego envía los resultados vía `postMessage` (`{ type: 'enso:game:result', numErrors, duration }`) y el front-end hace `POST /student/game/{id}/result`.

**Cambio en props de `Alumn/Dashboard`:** se añadió `gamePath: string` a `PendingGame`.

```ts
interface PendingGame {
    id: string;           // enso_collections_games.id
    name: string;
    collectionName: string;
    dueLabel: string;
    color?: string;
    gamePath: string;     // ← NUEVO: URL del juego a embeber en iframe
}
```

---

### 2.2 Perfil completo del alumno (ficha)

El análisis describe una **ficha central del alumno** con historial de juegos, gráficos de evolución, seguimientos, contactos y ficheros. Actualmente esto solo existe como `StudentsSlideOver` (panel lateral), que es demasiado limitado para la cantidad de información descrita.

| Página faltante | Ruta sugerida | Descripción |
| --- | --- | --- |
| `Sop/Cases/StudentProfile` | `GET /sop/students/{id}` | Ficha completa del alumno. Accesible desde la lista de estudiantes. |
| `Teacher/MyClass/StudentProfile` | `GET /teacher/students/{id}` | Versión reducida de la ficha, sin datos clínicos sensibles. |

**Props esperados para `Sop/Cases/StudentProfile`:**
```ts
interface Props {
    student: StudentSlideOverData;              // datos básicos
    trackingEntries: TrackingEntry[];           // historial SOP
    files: StudentFile[];                       // ficheros vinculados
    familyRelations: FamilyRelation[];          // tutor/familia
    gameResults: {                              // historial de juegos
        collectionName: string;
        gameName: string;
        domain: string;
        playedAt: string;
        numErrors: number;
        duration: number;
    }[];
    riskLevel: 'low' | 'medium' | 'high' | null;
    alerts: {
        id: number;
        description: string;
        level: 'error' | 'warning' | 'success';
        detectedAt: string;
    }[];
}
```

---

### 2.3 Chat del tutor legal

`Tutor/Dashboard` muestra `activeChatExists: boolean` y permite aprobar/rechazar solicitudes de chat. Sin embargo, **no hay una página donde el tutor pueda leer o participar en el chat** una vez aprobado.

| Página faltante | Ruta sugerida | Descripción |
| --- | --- | --- |
| `Tutor/Chat` | `GET /family/chat` | Vista de chat para el tutor legal. Acceso de solo lectura (o con participación, según diseño). |

**Props esperados:**
```ts
interface Props {
    conversationId: string;
    messages: ChatMessage[];    // mismo tipo que Sop/Chat y Alumn/MySpace
    currentUserId: string;
    studentName: string;
    sopName: string;
    status: 'approved' | 'closed';
}
```

---

### 2.4 Generación de informes (SOP)

El análisis menciona explícitamente la generación de **informes PDF** para reuniones con tutoría, familia, y documentación interna. No hay ninguna página ni ruta para esto.

| Página faltante | Ruta sugerida | Descripción |
| --- | --- | --- |
| `Sop/Reports` | `GET /sop/reports` | Generador de informes: seleccionar alumno, rango de fechas, tipo de informe. Previsualización y descarga en PDF. |

> Esta funcionalidad está relacionada con **ensō·Report** (IA de generación de texto). En el back-end implicaría un job en cola + endpoint de descarga.

---

### 2.5 Gestión de cursos y áreas formativas (Admin)

La base de datos tiene tablas `courses`, `training_areas` y la relación `enso_collections_courses` (colecciones asignadas a cursos). Sin embargo, **no hay ninguna página admin para gestionar cursos** ni para asignar colecciones a cursos.

| Página faltante | Ruta sugerida | Descripción |
| --- | --- | --- |
| `Admin/Directory/Courses` | `GET /admin/courses` | CRUD de cursos y áreas formativas. |
| (Parte de Collections) | — | En `Shared/CollectionEdit` debería poder asignarse la colección a uno o varios cursos. |

---

## 3. Rutas API faltantes

Además de las páginas, estos endpoints JSON serán necesarios para las páginas nuevas:

| Endpoint | Método | Usado por | Retorna |
| --- | --- | --- | --- |
| `GET /api/students/{id}/games` | GET | `Sop/Cases/StudentProfile` | Historial de resultados de juegos del alumno |
| `GET /api/students/{id}/alerts` | GET | `Sop/Cases/StudentProfile` | Alertas activas del alumno |
| `POST /api/games/{collectionGameId}/result` | POST | `Alumn/Game` | Registra resultado al terminar un juego |
| `GET /sop/reports/preview` | GET/POST | `Sop/Reports` | Previsualización de informe |
| `GET /sop/reports/{studentId}/pdf` | GET | `Sop/Reports` | Descarga PDF |

---

## 4. Gaps en el esquema de BD relacionados con el front

| Gap | Descripción | Impacto en front |
| --- | --- | --- |
| Asignación de roles a grupos | `enso_roles_assignations` solo tiene `enso_user_id`, no hay tabla para asignar rol a un `enso_group`. El front en `Admin/Directory/Groups` ya tiene el campo `roleId` en `GroupSlideOverData`, pero el back no tiene dónde persistirlo. | `GroupsSlideOver` tab "role" no puede guardarse hasta que exista la tabla. |
| `enso_users_games` PK duplicada | La PK `(game_id, student_id)` solo permite una partida por juego por alumno. Si se quiere historial de múltiples partidas hay que añadir `played_at` a la PK o crear una tabla separada. | La ficha de alumno con historial de juegos (`Sop/Cases/StudentProfile`) necesitaría múltiples entradas por juego. |
| Sin campo `risk` en `enso_users` | El front usa `risk: 'low' | 'medium' | 'high' | null` pero no hay columna en `enso_users` (calculado en back-end o pendiente de migración). | El riesgo del alumno tiene que venir calculado o de una tabla de métricas que no está en el SQL. |

---

## 5. Resumen priorizado

| Prioridad | Item | Tipo | Estado |
| --- | --- | --- | --- |
| ✅ | Convertir `Shared/Exercises`, `Collections`, `CollectionEdit` en páginas Inertia reales | WIP → funcional | Resuelto |
| ✅ | `Alumn/Games` — listado de juegos pendientes del alumno | Página nueva | Resuelto (integrado en `Alumn/Dashboard`) |
| ✅ | `Alumn/Game` — reproductor de juego | Página nueva | Resuelto (overlay iframe en `Alumn/Dashboard`) |
| ✅ | `Admin/Directory/GroupsCreate` — formulario de creación de grupo | Página nueva | Resuelto |
| 🟠 Media | `Sop/Cases/StudentProfile` — ficha completa del alumno (el SlideOver es insuficiente) | Página nueva | Pendiente |
| 🟠 Media | `Teacher/MyClass/StudentProfile` — vista reducida de la ficha para el profesor | Página nueva | Pendiente |
| 🟡 Baja | `Tutor/Chat` — el tutor legal no puede leer el chat una vez aprobado | Página nueva | Pendiente |
| 🟡 Baja | `Sop/Reports` — generación de informes PDF | Página nueva | Pendiente |
| 🟡 Baja | `Admin/Directory/Courses` — gestión de cursos | Página nueva | Pendiente |
