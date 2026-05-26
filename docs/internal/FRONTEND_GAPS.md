# Estado de implementación del front-end — Documento histórico

> **Nota importante**: Este documento recoge el análisis de gaps del front-end realizado **durante el desarrollo** de ensō. Muchos de los elementos listados como "pendientes" ya han sido implementados. El documento se conserva por su valor histórico y para la memoria técnica.
>
> Para el estado actual de páginas y rutas, consultar `docs/ROLES.md` (mapa de rutas completo) y el árbol real de `resources/js/Pages/`.

---

## Estado actual de implementación

### Páginas implementadas (37 páginas Inertia)

| Módulo | Página | Estado |
| --- | --- | --- |
| Auth | `Login` | ✅ |
| Auth | `Activation/SetPassword` | ✅ |
| Auth | `Activation/Error` | ✅ |
| Admin | `Dashboard` | ✅ |
| Admin | `Directory/Users` | ✅ |
| Admin | `Directory/UsersCreate` | ✅ |
| Admin | `Directory/Groups` | ✅ |
| Admin | `Directory/GroupsCreate` | ✅ |
| Admin | `Directory/Roles` | ✅ |
| Admin | `Directory/StudentReport` | ✅ Ficha completa del alumno |
| Admin | `Directory/TrackingCreate` | ✅ Formulario nuevo seguimiento |
| Admin | `Library/Exercises` | ✅ |
| Admin | `Library/Collections` | ✅ |
| Admin | `Library/CollectionForm` | ✅ |
| Admin | `Files` | ✅ |
| Admin | `Settings` | ✅ |
| SOP | `Dashboard` | ✅ |
| SOP | `Calendar` | ✅ |
| SOP | `Cases/Students` | ✅ |
| SOP | `Cases/Groups` | ✅ |
| SOP | `Cases/GroupsCreate` | ✅ |
| SOP | `Cases/StudentReport` | ✅ Ficha completa con edición |
| SOP | `Cases/TrackingCreate` | ✅ Formulario nuevo seguimiento |
| SOP | `Chat` | ✅ |
| SOP | `Library/Exercises` | ✅ |
| SOP | `Library/Collections` | ✅ |
| SOP | `Library/CollectionForm` | ✅ |
| Teacher | `Dashboard` | ✅ |
| Teacher | `MyClass/MyStudents` | ✅ |
| Teacher | `MyClass/MyClasses` | ✅ |
| Teacher | `MyClass/StudentReport` | ✅ Ficha reducida (solo lectura) |
| Teacher | `Library/Exercises` | ✅ |
| Teacher | `Library/Collections` | ✅ |
| Teacher | `Library/CollectionForm` | ✅ |
| Student | `Dashboard` | ✅ Reproductor de juegos inline |
| Student | `MySpace` | ✅ Chat y solicitud de apoyo |
| family | `Dashboard` | ✅ Aprobaciones de chat y citas |

---

## Páginas aún pendientes

| Prioridad | Página | Ruta | Descripción |
| --- | --- | --- | --- |
| 🟡 Baja | `Family/Chat` | `GET /family/chat` | El familiar legal no puede leer el chat una vez aprobado. Actualmente solo puede aprobar/rechazar, no visualizar la conversación. |
| 🟡 Baja | `Sop/Reports` | `GET /sop/reports` | Generación de informes PDF (ensō·Report). Requiere el job de IA implementado y endpoint de descarga. |
| 🟡 Baja | `Admin/Directory/Courses` | `GET /admin/courses` | CRUD de cursos y áreas formativas. La BD tiene las tablas `courses` y `training_areas` pero no hay UI para gestionarlas. |

---

## Endpoints API pendientes

| Endpoint | Usado por | Estado |
| --- | --- | --- |
| `GET /sop/reports/preview` | `Sop/Reports` | ❌ Pendiente (requiere ensō·Report) |
| `GET /sop/reports/{id}/pdf` | `Sop/Reports` | ❌ Pendiente |

---

## Arquitectura de templates (compartida entre roles)

Las páginas de Exercises, Collections y CollectionForm son funcionalmente iguales entre Admin, SOP y Teacher. Para evitar duplicación:

- `Components/templates/` contiene los **componentes template** con la lógica completa.
- Cada `Pages/{Rol}/Library/{Página}.tsx` es un **wrapper fino** que solo aporta el `baseUrl`.

```tsx
// Pages/Sop/Library/Exercises.tsx — solo esto
export default function Exercises(props) {
    return <ExercisesTemplate {...props} baseUrl="/sop" />;
}
```

El back-end usa renders separados por rol (no un componente Shared/) para mantener el middleware y los props tipados correctamente por rol.

---

## Juegos cognitivos implementados (21 juegos registrados en registry.tsx)

| Categoría | Componente | Estado |
| --- | --- | --- |
| Atención | `Gonogo` | ✅ |
| Atención | `StopSignal` | ✅ |
| Atención | `SustainedAttention` | ✅ |
| Atención | `VisualAttention` | ✅ |
| Atención | `AuditoryAttention` | ✅ |
| Memoria | `VisualMemory` | ✅ |
| Memoria | `ReverseSequence` | ✅ |
| Planificación | `TowerOfHanoi` | ✅ |
| Planificación | `TrailMaking` | ✅ |
| Planificación | `LogicalSequences` | ✅ |
| Planificación | `HiddenRule` | ✅ |
| Lenguaje | `KnownWords` | ✅ |
| Lenguaje | `LexicalDecision` | ✅ |
| Lenguaje | `WordsBox` | ✅ |
| Lenguaje | `PhonologicAwerness` | ✅ |
| Visuoespacial | `Ubongo` | ✅ |
| Visuoespacial | `OverlappedFigures` | ✅ |
| Visuoespacial | `VisualSearch` | ✅ |
| Visuoespacial | `ColorDiscrimination` | ✅ |
| Musical | `MelodicSequence` | ✅ |
| Musical | `RhythmMemory` | ✅ |
| Voz | `VoiceFlow` | ⚠️ Componente implementado — pendiente de registrar en `registry.tsx` |

Los 21 componentes registrados están en `registry.tsx` con su slug correspondiente. El `Play.tsx` los renderiza en modo nativo (sin iframe) cuando detecta el slug en el registry.
