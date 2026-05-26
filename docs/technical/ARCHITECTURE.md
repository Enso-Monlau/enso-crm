# ensō CRM — Arquitectura y decisiones técnicas

> Documento de referencia para la entrega del proyecto. Contiene las decisiones de arquitectura, la estructura del código y los flujos principales del sistema.

---

## 1. Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Back-end | Laravel (PHP) | 12.x / PHP 8.4 |
| Front-end | React + TypeScript | 19.x |
| SPA bridge | Inertia.js | 2.x |
| Base de datos | PostgreSQL | 16 |
| Estilos | Tailwind CSS | v4 |
| Build | Vite | 7.x |
| WebSockets | Laravel Reverb | — |
| Automatización | n8n (self-hosted) | latest |
| Infraestructura | Docker (PHP-FPM + Nginx + PostgreSQL + n8n) | — |

---

## 2. Arquitectura: Monolito con Inertia.js

ensō utiliza una arquitectura **monolítica** donde Laravel gestiona todas las rutas y la lógica de negocio. Inertia.js actúa como capa de transporte entre el servidor y el cliente, eliminando la necesidad de una API REST separada para las páginas.

```
Navegador (React + Inertia client)
        │
        │  Primera carga: HTML completo + bundle JS
        │  Navegaciones posteriores: XHR parcial (JSON)
        ▼
Laravel Controller
        │
        │  return Inertia::render('Pages/Component', $props)
        ▼
PostgreSQL (Eloquent ORM)
```

**Cuando un controlador recibe una petición Inertia:**
1. Detecta la cabecera `X-Inertia: true`
2. Retorna `{ component: 'Admin/Dashboard', props: {...} }` como JSON
3. Inertia en el cliente actualiza únicamente el componente, sin recargar la página

**Cuando un controlador recibe una petición normal (navegación directa):**
1. Retorna el HTML completo con el bundle JS incrustado
2. Inertia hidrata el componente React correspondiente

Las llamadas asíncronas (SlideOvers, buscadores, AsyncSelect) usan endpoints JSON bajo `/api/*` sin pasar por Inertia.

---

## 3. Comunicación en tiempo real (WebSockets)

Laravel Reverb gestiona los canales WebSocket. El cliente usa `window.Echo` (Laravel Echo + Pusher JS). Todos los eventos implementan `ShouldBroadcastNow` (síncronos, sin cola).

### Canales registrados (6)

| Canal | Tipo | Acceso | Propósito |
|---|---|---|---|
| `notifications.user.{id}` | Privado | Solo el propio usuario | Citas, solicitudes admin, colecciones |
| `chat.{supportRequestId}` | Privado | SOP/admin + alumno dueño | Mensajes de chat en vivo |
| `sop.inbox` | Privado | SOP + admin | Cambios de estado de conversaciones |
| `sop.appointments` | Privado | SOP + admin | Solicitudes de cita nuevas |
| `admin.requests` | Privado | Solo admin | Nuevas solicitudes al admin |

### Eventos broadcast (8)

| Evento | Canal | Disparado por |
|---|---|---|
| `ChatMessageSent` | `chat.*` | SOP o alumno envía mensaje |
| `StudentSentMessage` | `notifications.user.*` | Alumno envía mensaje (notifica al familiar) |
| `SupportRequestUpdated` | `sop.inbox` | Familiar aprueba/rechaza chat |
| `AppointmentRequested` | `sop.appointments` | Alumno o familiar solicita cita |
| `AppointmentUpdated` | `notifications.user.*` | Familiar o SOP actualiza estado de cita |
| `CollectionAssigned` | `notifications.user.*` | SOP asigna colección a grupos |
| `AdminRequestReceived` | `admin.requests` | SOP/teacher envía solicitud admin |
| `AdminRequestUpdated` | `notifications.user.*` | Admin resuelve/descarta solicitud |

Ver documentación completa en `technical/EVENTS.md`.

### Flujo de notificación
```
Acción en el servidor (ej: alumno solicita cita)
        ↓
Event Laravel (AppointmentRequested) → Reverb broadcast
        ↓
Canal privado sop.appointments
        ↓
Header.tsx SOP (listener) → setRealtimeNotifs()
        ↓
Dropdown con botones [Aceptar] [Rechazar] sin recarga
```

---

## 4. Estructura del código

### Back-end (`app/`)

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Admin/          ← Controladores del rol admin
│   │   │   ├── DashboardController
│   │   │   ├── UsersController
│   │   │   ├── GroupsController
│   │   │   ├── RolesController
│   │   │   ├── GamesController       ← catálogo de ejercicios
│   │   │   ├── CollectionsController
│   │   │   └── StudentReportController ← ficha completa del alumno
│   │   ├── Sop/
│   │   │   ├── DashboardController
│   │   │   ├── CalendarController    ← citas + aprobaciones familiar
│   │   │   ├── StudentsController
│   │   │   ├── GroupsController
│   │   │   ├── ChatController        ← WebSocket chat con alumno
│   │   │   ├── GamesController
│   │   │   ├── CollectionsController
│   │   │   └── StudentReportController
│   │   ├── Teacher/
│   │   │   ├── DashboardController
│   │   │   ├── StudentsController
│   │   │   ├── ClassesController
│   │   │   ├── GamesController
│   │   │   ├── CollectionsController
│   │   │   └── StudentReportController
│   │   ├── Student/
│   │   │   ├── DashboardController
│   │   │   ├── GamesController       ← guarda resultado de partida
│   │   │   ├── MoodController
│   │   │   ├── MySpaceController
│   │   │   └── SupportRequestController ← solicitud de chat
│   │   ├── Tutor/
│   │   │   ├── DashboardController
│   │   │   ├── SupportRequestController ← aprobar/rechazar chat
│   │   │   └── SessionController     ← aprobar/rechazar citas
│   │   ├── Auth/
│   │   │   ├── AuthController        ← login local
│   │   │   ├── MicrosoftAuthController ← OAuth Microsoft (Azure AD)
│   │   │   └── ActivationController  ← activación cuenta local
│   │   ├── Api/            ← Endpoints JSON (SlideOvers, buscadores)
│   │   │   ├── SearchController
│   │   │   ├── UsersController
│   │   │   ├── GroupsController      ← incluye asignación de colecciones
│   │   │   ├── RolesController
│   │   │   ├── StudentsController    ← incluye asignación de colecciones
│   │   │   ├── GamesController
│   │   │   ├── GameSessionsController ← toggle validez de sesión
│   │   │   └── AdminRequestsController ← solicitudes al admin
│   │   └── Concerns/
│   │       └── LoadsStudentReport    ← lógica compartida de ficha alumno
│   └── Middleware/
│       ├── HandleInertiaRequests   ← Comparte auth.user en todas las páginas
│       ├── CheckEnsoRole           ← middleware('role:X')
│       └── CheckEnsoSlug           ← middleware('slug:X')
└── Models/
    ├── EnsoUser            ← Usuario del CRM (activeRole, dashboardPath)
    ├── EnsoRole            ← Rol inmutable (admin, sop, teacher, student, family)
    ├── EnsoSlug            ← Permiso granular
    ├── EnsoGroup           ← Grupo manual
    ├── AdGroup             ← Grupo de Azure AD (sincronizado)
    ├── EnsoGame            ← Juego cognitivo (slug, path, category)
    ├── EnsoCollection      ← Colección de juegos
    ├── EnsoCollectionGame  ← Juego dentro de colección + parámetros + risk_rules
    ├── EnsoGameSession     ← Resultado de una partida (is_valid toggle por SOP)
    ├── EnsoSopTracking     ← Notas de seguimiento del SOP (con adjuntos PDF)
    ├── EnsoAppointment     ← Cita (status: pending_family / approved / rejected)
    ├── EnsoSupportRequest  ← Solicitud de chat alumno↔SOP
    ├── EnsoChatMessage     ← Mensajes de una conversación de apoyo
    ├── EnsoAdminRequest    ← Solicitudes de usuarios al admin
    ├── EnsoMessage         ← Mensajería interna (To/CC/BCC)
    └── EnsoFile            ← Archivo adjunto (table_name + fk_id)
```

### Front-end (`resources/js/`)

```
resources/js/
├── Pages/
│   ├── Admin/
│   │   ├── Dashboard.tsx
│   │   ├── Directory/
│   │   │   ├── Users.tsx, UsersCreate.tsx
│   │   │   ├── Groups.tsx, GroupsCreate.tsx
│   │   │   ├── Roles.tsx
│   │   │   ├── StudentReport.tsx    ← ficha completa del alumno
│   │   │   └── TrackingCreate.tsx   ← formulario nuevo seguimiento
│   │   ├── Library/
│   │   │   ├── Exercises.tsx, Collections.tsx, CollectionForm.tsx
│   │   ├── Files.tsx
│   │   └── Settings.tsx
│   ├── Sop/
│   │   ├── Dashboard.tsx, Calendar.tsx, Chat.tsx
│   │   ├── Cases/
│   │   │   ├── Students.tsx, Groups.tsx, GroupsCreate.tsx
│   │   │   ├── StudentReport.tsx    ← ficha completa del alumno (con edición)
│   │   │   └── TrackingCreate.tsx
│   │   └── Library/
│   │       ├── Exercises.tsx, Collections.tsx, CollectionForm.tsx
│   ├── Teacher/
│   │   ├── Dashboard.tsx
│   │   ├── MyClass/
│   │   │   ├── MyStudents.tsx, MyClasses.tsx
│   │   │   └── StudentReport.tsx    ← ficha reducida (sin datos clínicos)
│   │   └── Library/
│   │       ├── Exercises.tsx, Collections.tsx, CollectionForm.tsx
│   ├── Student/
│   │   ├── Dashboard.tsx            ← reproductor de juegos inline
│   │   └── MySpace.tsx              ← chat y solicitud de apoyo
│   ├── Tutor/
│   │   └── Dashboard.tsx            ← aprobaciones de chat y citas
│   └── Auth/
│       ├── Login.tsx
│       └── Activation/
│           ├── SetPassword.tsx, Error.tsx
├── Components/
│   ├── ui/          ← Átomos sin lógica de negocio
│   │   ├── Avatar, Badge, Button, Card, EventBadge, IconWrapper
│   │   ├── LogLine, Logo, ProgressBar, RoleBadge, SlideOver
│   │   ├── Table, Tag, TextArea, TextInput
│   ├── shared/      ← Compuestos reutilizables entre roles
│   │   ├── AsyncSelect, CalendarDay, CalendarToolbar, ChatHeader, ChatInput, ChatMessage
│   │   ├── CollectionCard, DualRangeSlider, GameCard, GameListItem, InboxListItem
│   │   ├── KpiCard, MoodSelector, PageHeader, Pagination, QuickActionButton
│   │   ├── RecentActivityList, SearchBar, SegmentedControl, SelectInput, SelectedItem
│   │   ├── TableToolbar, Tabs, UnitInput, gameIconMap
│   ├── modules/     ← Bloques funcionales con lógica de dominio
│   │   ├── AdminRequestForm, AdminRequestsPanel, AppointmentsSlideOver, Calendar
│   │   ├── CollectionEditorCard, ComposeMessage, DashboardAlertsList, DashboardQuickActions
│   │   ├── GameSelectorPanel, GameSlideOver, GroupsSlideOver, GroupsTable
│   │   ├── HelpRequestWidget, InboxToolbar, MessageDetail, PendingCollectionsPanel
│   │   ├── Play, RiskAlertsTable, RoleSlideOver, RolesTable, SopActiveCasesPanel
│   │   ├── StudentsSlideOver, SuggestionsBox, SystemLogsPanel, TodayInClassTable
│   │   ├── UsersSlideOver, UsersTable
│   ├── templates/   ← Páginas completas compartidas entre roles (ver sección siguiente)
│   │   ├── CollectionsPage, CollectionFormPage, ExercisesPage
│   │   ├── GroupsCreateTemplate, StudentReportTemplate, TrackingCreateTemplate
│   ├── games/       ← 21 juegos en 7 categorías + registry.tsx (slug → componente)
│   │   ├── attention/    ← Gonogo, StopSignal, SustainedAttention, VisualAttention, AuditoryAttention
│   │   ├── memory/       ← VisualMemory, ReverseSequence
│   │   ├── planning/     ← TowerOfHanoi, TrailMaking, LogicalSequences, HiddenRule
│   │   ├── language/     ← KnownWords, LexicalDecision, WordsBox, PhonologicAwerness
│   │   ├── visuospatial/ ← Ubongo, OverlappedFigures, VisualSearch, ColorDiscrimination
│   │   ├── musicals/     ← MelodicSequence, RhythmMemory
│   │   └── VoiceFlow/    ← VoiceFlow (reconocimiento voz ES/CA/EN)
│   └── layout/      ← Header (suscripciones WebSocket), SideBar (navegación por rol)
├── Layouts/
│   ├── MainLayout.tsx      ← Layout staff (sidebar colapsable + header con notificaciones)
│   └── GamifiedLayout.tsx  ← Layout alumno/familiar (cabecera simplificada, sin sidebar)
└── types/
    └── index.d.ts          ← Role, User, PageProps, UpcomingNotification, ActionNotification, TutorStudent
```

### Patrón de templates (Components/templates/)

Varias páginas son funcionalmente idénticas entre roles (Exercises, Collections, CollectionForm, StudentReport…). Para evitar duplicación, la lógica completa reside en un **componente template** en `Components/templates/`. Cada página en `Pages/{Rol}/` es un **wrapper fino** que solo aporta el `baseUrl` u otros props mínimos de contexto:

```tsx
// Pages/Admin/Library/Exercises.tsx
export default function Exercises(props) {
    return <ExercisesTemplate {...props} baseUrl="/admin" />;
}

// Pages/Sop/Library/Exercises.tsx
export default function Exercises(props) {
    return <ExercisesTemplate {...props} baseUrl="/sop" />;
}
```

**Inventario de templates y wrappers que los usan:**

| Template | Props clave | Wrappers |
|---|---|---|
| `ExercisesPage` | `baseUrl` | `Admin/Library/Exercises`, `Sop/Library/Exercises`, `Teacher/Library/Exercises` |
| `CollectionsPage` | `baseUrl` | `Admin/Library/Collections`, `Sop/Library/Collections`, `Teacher/Library/Collections` |
| `CollectionFormPage` | `baseUrl` | `Admin/Library/CollectionForm`, `Sop/Library/CollectionForm`, `Teacher/Library/CollectionForm` |
| `GroupsCreateTemplate` | `backUrl`, `availableTutors`, `availableRoles`, `defaultRoleId` | `Admin/Directory/GroupsCreate`, `Sop/Cases/GroupsCreate` |
| `StudentReportTemplate` | `student`, `trackings`, `sessions`, `baseUrl`, `canEdit` | `Admin/Directory/StudentReport`, `Sop/Cases/StudentReport`, `Teacher/MyClass/StudentReport` |
| `TrackingCreateTemplate` | `student`, `baseUrl` | `Admin/Directory/TrackingCreate`, `Sop/Cases/TrackingCreate` |

**Regla importante:** aunque el front comparte un template, el back-end debe hacer renders separados por rol. Los props son idénticos, pero Inertia necesita la ruta exacta del componente:

```php
// ✓ Correcto — render separado por rol
Inertia::render('Admin/Library/Exercises', $props);
Inertia::render('Sop/Library/Exercises', $props);

// ✗ Incorrecto — no renderizar el template directamente
Inertia::render('Components/templates/ExercisesPage', $props);
```

Si necesitas ocultar una funcionalidad solo para un rol (p.ej. el botón "Nueva Colección" en Teacher), añade la lógica en el wrapper de ese rol, nunca en el template.

---

## 5. Sistema de roles y permisos (RBAC)

### Roles del sistema (inmutables)

| Rol | Dashboard | Acceso |
|---|---|---|
| `admin` | `/admin/dashboard` | Gestión completa del sistema |
| `sop` | `/sop/dashboard` | Orientación, seguimientos, chat, alertas |
| `teacher` | `/teacher/dashboard` | Sus clases y alumnos |
| `student` | `/student/dashboard` | Juegos gamificados, chat SOP |
| `family` | `/family/dashboard` | Progreso del hijo, aprobación de solicitudes |

### Resolución de rol (`EnsoUser::activeRole()`)

El sistema evalúa dos niveles en orden de prioridad; el primero que aplica gana:

```
Nivel 1 (máxima prioridad) → Asignación vía grupo Enso del sistema (is_system = true)
        enso_roles_group_assignations (enso_group_id → role_id)

Nivel 2 → Asignación vía grupo de Azure AD
        enso_roles_ad_group_assignations (ad_group_id → role_id)

Fallback → Rol 'student' por defecto
```

### Permisos (slugs)

Cada rol tiene asociado un conjunto de slugs. Los middlewares de Laravel validan el acceso:

```php
// En routes/web.php
Route::middleware(['auth', 'role:sop', 'slug:support.manage'])->group(...)
```

Los slugs principales por rol:

| Slug | admin | sop | teacher | student | family |
|---|---|---|---|---|---|
| `dashboard.{rol}` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `users.manage` | ✓ | | | | |
| `groups.manage` | ✓ | | | | |
| `students.view` | | ✓ | ✓ | | |
| `collections.manage` | ✓ | ✓ | ✓ | | |
| `support.manage` | | ✓ | | | |
| `chat.access` | | ✓ | | ✓ | |
| `exercises.play` | | | | ✓ | |
| `support.approve` | | | | | ✓ |
| `children.view` | | | | | ✓ |

---

## 6. Autenticación (Microsoft OAuth / Azure AD) y Activación de cuenta

### Flujo para usuarios de Monlau (`source = 'ad'`)

```
Usuario hace clic en "Entrar con Microsoft"
        ↓
GET /auth/microsoft → Redirect Microsoft OAuth (Laravel Socialite)
        ↓
Usuario se autentica en Microsoft
        ↓
GET /auth/microsoft/callback (MicrosoftAuthController)
        ↓
1. Socialite → perfil (email, nombre, azure_id)
2. Upsert EnsoUser (source='ad', external_user_id → users.id via tabla emails)
3. Microsoft Graph API → GET /me/memberOf → grupos AD
4. Upsert ad_groups + sync enso_user_ad_groups
5. Propagar a enso_groups vía enso_groups_ad
6. activeRole() → rol resuelto en 2 niveles + fallback
        ↓
Redirect → dashboardPath() (ej: /sop/dashboard)
```

### Flujo para usuarios locales (`source = 'local'`)

```
POST /login (email + contraseña)
        ↓
Auth::attempt() sobre enso_users
        ↓
Session::regenerate()
        ↓
Redirect → dashboardPath()
```

---

## 7. Flujo de juego (reproductor `Play.tsx`)

### Dos modos de ejecución

**Modo componente React (juego nativo):**
- El juego tiene un `slug` registrado en `registry.tsx`
- `Play.tsx` renderiza el componente directamente con los `params` de configuración
- El juego llama a `onGameComplete({ numErrors, duration, detail })` al finalizar

**Modo iframe (juego externo):**
- El slug no está en el registry o es `undefined`
- `Play.tsx` renderiza `<iframe src={gamePath}>`
- El juego externo emite `window.parent.postMessage({ type: 'enso:game:result', numErrors, duration }, '*')`
- `Play.tsx` escucha `window.addEventListener('message', ...)` y recoge el resultado

### Flujo completo

```
SOP crea Colección
        └── Añade juegos con params (min/max errors, tiempo, xp, risk_rules)
        └── Asigna la colección a grupos o alumnos individuales
                ↓
Alumno accede al dashboard → DashboardController
        └── Calcula juegos pendientes (colecciones asignadas − sesiones jugadas)
        └── Retorna pendingGames[]
                ↓
Alumno pulsa "Jugar" → Play.tsx se abre en pantalla completa
        └── resolveGame(slug) → GAME_REGISTRY
                ├── Registrado → renderiza componente React
                └── No registrado → renderiza <iframe>
                ↓
Juego finaliza → onGameComplete / postMessage
                ↓
POST /student/game/{collectionGameId}/result
        └── Valida numErrors y duration
        └── Crea EnsoGameSession
        └── Evalúa risk_rules → genera alertas automáticas
                ↓
Inertia back() → Dashboard refresca (juego desaparece de pendientes)
```

---

## 8. Colecciones y parámetros de juego

Cada juego dentro de una colección tiene parámetros individuales configurados por el SOP:

| Campo | Tipo | Función |
|---|---|---|
| `min_errors` / `max_errors` | int | Rango de errores esperado |
| `min_time` / `max_time` | int (ms) | Rango de duración esperado |
| `xp` | int | Puntos de experiencia que gana el alumno |
| `risk_rules` | JSON | Reglas de alerta: `{ level, minTime, maxTime, minErrors, maxErrors }` |

Las `risk_rules` se evalúan automáticamente al finalizar cada sesión. Si los valores caen en un rango definido, el sistema genera una alerta visible al SOP.

---

## 9. Modelo de datos (entidades principales)

```
enso_users ──────────────────────── Usuarios del CRM
    ├── enso_roles_assignations     Asignación directa de rol
    ├── enso_users_groups           Miembro de grupo Enso
    ├── enso_user_ad_groups         Miembro de grupo AD (sincronizado)
    ├── enso_sop_tracking           Notas de seguimiento (SOP)
    ├── enso_student_moods          Estado de ánimo diario
    ├── enso_game_sessions          Resultados de partidas
    ├── enso_appointments           Citas
    ├── enso_messages               Mensajes enviados
    ├── enso_files                  Archivos adjuntos
    └── enso_support_requests       Solicitudes de chat con el SOP

enso_groups ─────────────────────── Grupos manuales
    ├── enso_users_groups           Miembros directos
    ├── enso_groups_ad              Grupos AD incluidos
    ├── enso_group_teachers         Profesores asignados
    └── enso_collections_groups     Colecciones asignadas

enso_collections ────────────────── Colecciones de juegos
    ├── enso_collections_games      Juego + parámetros + risk_rules
    ├── enso_collections_groups     Asignación a grupos
    └── enso_users_collections      Asignación individual

enso_games ──────────────────────── Catálogo de juegos
    ├── category_id                 Categoría cognitiva
    ├── slug                        Identificador para el GAME_REGISTRY
    └── path                        URL de fallback (modo iframe)
```

---

## 10. Convenciones de código

### Back-end
- Controladores de página → `Inertia::render('Rol/Página', $props)`
- Controladores de API → `response()->json([...])`
- Paginación → shape siempre `{ currentPage, totalItems, pageSize }`
- Queries PostgreSQL → siempre `ILIKE` (insensible a mayúsculas)

### Front-end

**Alias de import** (configurado en `vite.config.ts`):
```
@/ → resources/js/
```

**Imports habituales:**
```tsx
import MainLayout from '@/Layouts/MainLayout';
import { PageHeader } from '@/Components/shared/PageHeader';
import { Button } from '@/Components/ui/Button';
import { CollectionCard } from '@/Components/shared/CollectionCard';
import type { GameParams } from '@/Components/games/registry';
import { usePage, router, Head } from '@inertiajs/react';
```

**Reglas:**
- No es necesario `import React` — JSX transform automático (React 17+)
- Llamadas Inertia: `router.get/post/put/delete(url, data)`
- Tailwind v4 sin archivo de configuración (`@tailwindcss/vite`)
- Variables de diseño semánticas: `bg-bg-card`, `text-text-main`, `bg-brand-surface`…
- Prohibidas clases arbitrarias de Tailwind (`bg-[#abc123]`, `w-[123px]`)
- Dirección de imports en componentes: `modules/` → `shared/` → `ui/`; nunca al revés
- Los templates importan siempre desde `@/` (alias absoluto), nunca con rutas relativas `../../`

### Añadir un nuevo juego
1. Crear el componente en `resources/js/Components/games/{categoria}/NomJoc.tsx`
2. El componente debe aceptar `GameComponentProps` y llamar a `onGameComplete(result)`
3. Registrarlo en `registry.tsx`: `'slug-del-juego': NomJoc`
4. Añadir el registro en `enso_games` con el mismo `slug`

---

## 11. Flujo de comunicación y notificaciones (Tutor, Alumno, SOP)

### Modelo de datos

**`enso_support_requests`** — Solicitudes de chat entre alumno y SOP

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | bigint PK | |
| `student_id` | FK `enso_users` | Alumno que solicita o recibe la solicitud |
| `sop_id` | FK nullable `enso_users` | SOP asignado (se asigna al entrar al chat) |
| `requested_by` | `student` \| `sop` | Quién inició la solicitud |
| `status` | `pending_family` \| `approved` \| `rejected` \| `closed` | Estado del flujo |

**`enso_chat_messages`** — Mensajes de una conversación de soporte

| Campo | Tipo | Descripción |
|---|---|---|
| `support_request_id` | FK `enso_support_requests` | Conversación a la que pertenece |
| `sender_id` | FK `enso_users` | Quién envía el mensaje |
| `content` | text | Contenido del mensaje |
| `sent_at` | timestamp | Momento de envío |

**`enso_appointments`** — Citas SOP ↔ Alumno (campos relevantes añadidos)

| Campo | Tipo | Descripción |
|---|---|---|
| `student_id` | FK nullable `enso_users` | Alumno al que va dirigida |
| `sop_id` | FK nullable `enso_users` | SOP que la creó |
| `status` | `pending_family` \| `approved` \| `rejected` | Estado de aprobación |

> Las citas con un alumno que **tiene familiar** se crean con `status = 'pending_family'`. Las citas internas del SOP o con alumnos sin familiar se crean directamente con `status = 'approved'`.

---

### Flujo: Chat alumno ↔ SOP

```
[Prerequisito] El alumno debe tener familiar legal asignado

Alumno (MySpace) → POST /student/support-request
    → crea EnsoSupportRequest { status: pending_family }
    → broadcast(SupportRequestUpdated) → sop.inbox
    ← SOP ve la nueva conversación en tiempo real sin recargar

Familiar (Dashboard) aprueba → POST /family/chat-requests/{id}/approve
    → status → approved
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP: inbox actualizado; campana verde

Familiar rechaza → POST /family/chat-requests/{id}/reject
    → status → rejected
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP: campana amarilla "Chat rechazado por el familiar"

Chat activo (status = approved):
  Alumno envía: POST /student/support-request/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}
      → broadcast(StudentSentMessage) → notifications.user.{family_id}
  SOP envía: POST /sop/chat/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}

Cierre:
  POST /sop/chat/{id}/close  o  POST /student/support-request/{id}/close
      → status → closed
      → broadcast(SupportRequestUpdated) → sop.inbox
```

---

### Flujo: Sesión SOP → Alumno (citas)

```
SOP (Calendario) crea cita con alumno como asistente
    → CalendarController comprueba si el alumno tiene familiar
    → Tiene familiar:    EnsoAppointment { status: pending_family }
    → No tiene familiar: EnsoAppointment { status: approved }

Familiar aprueba → POST /family/sessions/{id}/approve
    → status → approved
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP: campana verde + calendario recarga datos (router.reload)

Familiar rechaza → POST /family/sessions/{id}/reject
    → status → rejected
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP: campana roja + badge warning en el calendario
    ← Slide-over en modo lectura: banner "Sesión rechazada por el familiar"
```

---

### Canales WebSocket y eventos

| Canal | Tipo | Suscriptores |
|---|---|---|
| `private-chat.{support_request_id}` | Privado | SOP, admin, alumno propietario |
| `private-notifications.user.{user_id}` | Privado | El propio usuario |
| `private-sop.inbox` | Privado | SOP y admin |

| Evento | Canal(es) | Payload clave |
|---|---|---|
| `ChatMessageSent` | `chat.{id}` | Datos del mensaje |
| `StudentSentMessage` | `notifications.user.{family_id}` | `{ studentName }` |
| `SupportRequestUpdated` | `sop.inbox` + `notifications.user.{student_id}` | `{ conversation, familyName }` |
| `AppointmentUpdated` | `notifications.user.{sop_id}` | `{ id, title, status, familyName, dateLabel }` |

### Comportamiento del inbox SOP en tiempo real

`Sop/Chat.tsx` mantiene la lista de conversaciones en estado local (`useState`). Al recibir `SupportRequestUpdated`:
- Si la conversación ya existe → se mueve al principio con el estado actualizado
- Si es nueva → se inserta al principio
- El panel derecho (`liveActive`) deriva el estado de la lista → refleja el cambio al instante

Si el alumno cierra el chat mientras el SOP lo tiene abierto, el panel pasa a "Cerrado" y el input se desactiva en cuestión de segundos.

### Restricciones: alumno sin familiar

| Contexto | Comportamiento |
|---|---|
| `Student/MySpace` (status `none`) | Muestra `NoFamilyScreen`; no hay botón de solicitud |
| `POST /student/support-request` | `abort_unless(guardians()->exists(), 422)` |
| Creación de cita en el calendario | Si el alumno no tiene familiar → `status = 'approved'` directamente |

---

## 12. Creación de usuarios locales y flujo de activación (n8n)

Los usuarios locales (psicólogas externas, usuarios no vinculados a Azure AD) se crean manualmente por el admin y activan la cuenta vía un enlace enviado por correo. El envío del correo se externaliza a **n8n** (plataforma de automatización self-hosted), que actúa como servicio de envío de emails SMTP sin exponer credenciales al CRM.

### Arquitectura del flujo

```
Admin → POST /admin/users
        │
        ├── Crea EnsoUser { source: 'local', status: 'pending', password: null }
        ├── Crea EnsoRoleAssignation
        └── ActivationService::createActivationFlow($user)
                │
                ├── Genera token aleatorio de 64 chars (único en BD)
                ├── activation_expires_at = now() + 48h
                └── HTTP POST → n8n webhook (N8N_ACTIVATION_WEBHOOK)
                        │
                        ├── Payload: { email, name, activation_url }
                        └── n8n envía email SMTP con plantilla HTML en castellano
                                └── "Activa tu cuenta ENSÔ — [botón activación]"
```

```
Usuario recibe email → GET /activate/{token}
        │
        ├── ActivationController::showForm()
        │       ├── Valida: token existe + no caducado (activation_expires_at)
        │       ├── OK → renderiza SetPassword.tsx
        │       └── KO → renderiza Activation/Error.tsx
        │
Usuario introduce contraseña → POST /activate/{token}
        └── ActivationController::activate()
                ├── Valida: min 8 chars, confirmado
                ├── Guarda password (hash bcrypt)
                ├── Borra activation_token + activation_expires_at
                ├── status = 'active', email_verified_at = now()
                └── Redirect → /login (con mensaje de éxito)
```

### Campos de activación en `enso_users`

| Campo | Tipo | Descripción |
|---|---|---|
| `source` | `'local'` \| `'ad'` | Origen del usuario |
| `status` | `'pending'` \| `'active'` \| `'inactive'` | `'pending'` hasta la activación |
| `password` | string nullable | `null` hasta que el usuario activa la cuenta |
| `activation_token` | string(64) unique nullable | Token de activación de un solo uso |
| `activation_expires_at` | timestamp nullable | Caducidad: 48 horas desde la creación |
| `email_verified_at` | timestamp nullable | Se establece al completar la activación |

### Integración n8n

n8n se ejecuta como contenedor Docker (puerto `5678`) y expone un webhook vía HTTP POST. El CRM le envía una petición HTTP desde `ActivationService` con el payload `{ email, name, activation_url }`. n8n gestiona la conexión SMTP y retorna `{ status: "ok" }`.

```
# docker-compose.yml
n8n:
  image: n8nio/n8n:latest
  ports: ["5678:5678"]
  # workflow: n8n/workflows/activation-enso.json
```

```php
// config/services.php
'n8n' => [
    'activation_webhook' => env('N8N_ACTIVATION_WEBHOOK'),
]
```

El envío del correo **no falla la creación del usuario**: si el webhook no responde, el usuario queda creado con `status = 'pending'` y el admin puede reenviar la activación manualmente.

### Páginas front-end

| Página | Ruta | Componente |
|---|---|---|
| Formulario creación usuario | `GET /admin/users/create` | `Admin/Directory/UsersCreate.tsx` |
| Establecer contraseña | `GET /activate/{token}` | `Auth/Activation/SetPassword.tsx` |
| Token inválido / caducado | `GET /activate/{token}` (error) | `Auth/Activation/Error.tsx` |

### Rutas

| Método | URL | Controlador | Middleware |
|---|---|---|---|
| `GET` | `/admin/users/create` | `Admin\UsersController@create` | `auth`, `role:admin` |
| `POST` | `/admin/users` | `Admin\UsersController@store` | `auth`, `role:admin` |
| `GET` | `/activate/{token}` | `Auth\ActivationController@showForm` | `guest` |
| `POST` | `/activate/{token}` | `Auth\ActivationController@activate` | `guest` |

---

## 13. Sistema de Diseño y UI/UX

### Filosofía visual: Soft UI

ensō sigue un sistema de diseño **Soft UI**: superficies suaves con sombras sutiles, bordes redondeados, paleta de colores apagada y tipografía legible. No es un diseño plano ni un diseño material; prioriza la legibilidad y la calma visual para un entorno de uso profesional prolongado.

- **Tipografía**: Inter (textos generales), Mono (datos numéricos, códigos, IDs).
- **Iconografía**: Lucide React (conjunto único, sin mezcla de librerías).

### Tailwind v4 y variables CSS semánticas

El proyecto usa Tailwind CSS v4 **sin archivo de configuración**. Todos los tokens de diseño se definen como variables CSS en la hoja de estilos global y se consumen mediante clases semánticas:

```css
/* Variables semánticas globales */
--color-bg-card:        #ffffff;
--color-text-main:      #1a1a2e;
--color-brand-surface:  #f0eeff;

/* Variables por etapa educativa */
--color-fp-primary:     #7c3aed;
--color-eso-surface:    #eff6ff;
```

```html
<!-- Uso en componentes -->
<div class="bg-bg-card text-text-main rounded-xl shadow-soft">
```

**Reglas de uso:**
- Prohibido el uso de clases arbitrarias de Tailwind (`bg-[#abc123]`, `w-[123px]`).
- Todos los colores, espaciados y sombras personalizados deben definirse como variable CSS con nombre semántico.
- Las variables de etapa (`fp`, `eso`, `bach`) permiten adaptar la UI al contexto educativo sin tocar componentes.

### Estructura atómica de componentes

```
resources/js/Components/
├── ui/          ← Átomos: Button, Badge, Avatar, Card, Input, Table, SlideOver…
│                   Sin lógica de negocio. Solo presentación.
├── shared/      ← Compuestos: SearchBar, Pagination, GameCard, CollectionCard…
│                   Combinan átomos. Reutilizables entre roles.
├── modules/     ← Bloques funcionales: Play, Calendar, RiskAlertsTable, AdminRequestForm…
│                   Tienen lógica de dominio. Específicos de un flujo.
├── templates/   ← Páginas completas compartidas entre roles.
│                   Contienen la UI y lógica de una página entera. Los wrappers en
│                   Pages/{Rol}/ les aportan el baseUrl y props de contexto.
│                   Ver sección "Patrón de templates" en §4.
├── games/       ← Componentes de juegos cognitivos + registry.tsx
└── layout/      ← Header y SideBar (solo usados en Layouts/)
```

La dirección de dependencia es estricta: `modules/` y `templates/` pueden importar de `shared/` y `ui/`; `shared/` puede importar de `ui/`; nunca al revés.

### Layouts diferenciados por rol

| Layout | Roles | Características |
|---|---|---|
| `MainLayout.tsx` | admin, sop, teacher | Sidebar colapsable + header con notificaciones persistentes |
| `GamifiedLayout.tsx` | student, family | Cabecera simplificada, sin sidebar, fondo de juego |

---

## 14. Procesamiento Asíncrono (Colas y Jobs)

ensō delega el procesamiento intensivo a jobs de **Laravel Queue** para no bloquear la interfaz ni las peticiones HTTP. Los jobs se ejecutan en segundo plano mediante un worker de cola.

### Jobs implementados

#### ensō·Insight
Analiza tendencias en los resultados de sesiones de juego de un alumno. Se encola automáticamente tras guardar una nueva `EnsoGameSession`.

**Detecta:**
- Caída progresiva de atención en sesiones consecutivas.
- Altos niveles de impulsividad repetidos (errores de comisión en Go/No-Go, Stop Signal).
- Diferencias significativas entre dominios cognitivos (p.ej. buena memoria, planificación muy baja).
- Resultados muy inestables a lo largo del tiempo.

**Salida:** actualiza el campo `risk` del alumno (`low | medium | high`) y genera entradas en la tabla de alertas visibles en `Sop/Dashboard`.

#### ensō·Report
Genera un resumen textual del estado cognitivo del alumno a partir de los datos analizados por Insight. Se encola al solicitar un informe desde `Sop/Reports`.

**Salida:** documento de texto estructurado (sin lenguaje clínico) exportable a PDF. El archivo generado se guarda en `enso_files` con `isAutoGenerated = true`.

### Configuración de colas

```php
// config/queue.php — driver recomendado en producción
'default' => env('QUEUE_CONNECTION', 'database'),

// Arrancar el worker
// php artisan queue:work --queue=default --tries=3
```

```env
QUEUE_CONNECTION=database
```

Los jobs fallidos se registran en `failed_jobs` y pueden reinspeccionarse con `php artisan queue:failed`.

---

## 15. Infraestructura y Despliegue

### Orquestación Docker

Todos los servicios se orquestan con **Docker Compose**. El entorno de producción y desarrollo comparte la misma definición de servicios:

```yaml
# docker-compose.yml (esquema simplificado)
services:

  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    depends_on: [php]
    # Proxy inverso → php:9000 (FastCGI)

  php:
    build: .  # PHP 8.4-FPM + extensiones Laravel
    expose: [9000]
    depends_on: [postgres]

  postgres:
    image: postgres:16
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]

  reverb:
    # Laravel Reverb arranca dentro del mismo contenedor PHP
    # php artisan reverb:start --port=8080
    expose: [8080]

  n8n:
    image: n8nio/n8n:latest
    ports: ["5678:5678"]
    volumes: [n8n_data:/home/node/.n8n]
    # workflow: n8n/workflows/activation-enso.json
```

### Mapa de puertos y responsabilidades

| Servicio | Puerto externo | Puerto interno | Responsabilidad |
|---|---|---|---|
| Nginx | 80 / 443 | — | Proxy inverso; termina SSL; sirve assets estáticos |
| PHP-FPM | — | 9000 | Ejecuta Laravel (Inertia, jobs, comandos Artisan) |
| PostgreSQL | 5432 | 5432 | Base de datos principal |
| Laravel Reverb | — | 8080 | Servidor WebSocket (canales privados) |
| n8n | 5678 | 5678 | Automatización: envío de emails de activación SMTP |

### Variables de entorno críticas

```env
# Base de datos
DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432

# WebSockets (Reverb)
BROADCAST_CONNECTION=reverb
REVERB_APP_KEY=...
REVERB_APP_SECRET=...

# OAuth Azure AD
AZURE_CLIENT_ID=...
AZURE_CLIENT_SECRET=...
AZURE_TENANT_ID=...

# n8n (activación de usuarios)
N8N_ACTIVATION_WEBHOOK=http://n8n:5678/webhook/activation

# Colas
QUEUE_CONNECTION=database
```

### Comandos de arranque en desarrollo

```bash
# 1. Levantar contenedores
docker compose up -d

# 2. Migraciones y seeders
php artisan migrate:fresh --seed

# 3. Compilar assets
npm run dev

# 4. WebSockets (Reverb)
php artisan reverb:start

# 5. Worker de colas (Insight + Report)
php artisan queue:work
```

---

## 16. Informe de alumno (SOP Tracking + Sesiones de Juego)

El módulo de informes proporciona una **ficha completa del alumno** accesible desde tres roles con distintos permisos.

### Rutas

| Rol | Ruta | Middleware | Permisos |
|---|---|---|---|
| SOP | `GET /sop/students/{id}/report` | `role:sop`, `slug:support.manage` | Lectura y escritura |
| Teacher | `GET /teacher/students/{id}/report` | `role:teacher`, `slug:students.view` | Solo lectura |
| Admin | `GET /admin/users/{id}/report` | `role:admin`, `slug:users.manage` | Lectura y escritura |

### Contenido de la ficha

```
StudentReport
├── Datos básicos del alumno (nombre, DNI, grupo, nivel de riesgo)
├── Historial de sesiones de juego
│   ├── Nombre del juego, colección, fecha, errores, duración
│   └── Toggle de validez por sesión (PATCH /api/game-sessions/{id}/is-valid)
└── Seguimientos cualitativos (EnsoSopTracking)
    ├── Fecha, notas de texto libre, autor
    ├── Adjunto PDF opcional
    ├── Formulario de creación: GET /{role}/{path}/trackings/create
    ├── Edición inline: PUT /{role}/{path}/trackings/{trackingId}
    └── Eliminación: DELETE /{role}/{path}/trackings/{trackingId}
```

### Lógica compartida

La lógica de carga de datos se centraliza en el trait `LoadsStudentReport` (`app/Http/Controllers/Concerns/LoadsStudentReport.php`), utilizado por los tres controladores `StudentReportController`. Garantiza que la misma información se exponga con las mismas consultas independientemente del rol que accede.

### Descarga de ficheros de seguimiento

Los archivos adjuntos a seguimientos se sirven desde la ruta autenticada:

```
GET /files/tracking/{fileId}
```

Esta ruta resuelve el nombre del fichero a partir del seguimiento vinculado y devuelve el fichero con el formato `Seguimiento {fecha} - {nombre alumno}.pdf`.

---

## 17. Sistema de solicitudes al administrador (AdminRequests)

Cualquier usuario autenticado puede enviar solicitudes al administrador del sistema mediante un formulario disponible en el dashboard de SOP y Teacher.

### Tipos de solicitud

| Tipo | Descripción |
|---|---|
| `suggestion` | Sugerencia de mejora |
| `create_user` | Solicitud de creación de usuario |
| `modify_role` | Solicitud de cambio de rol |
| `other` | Otros |

### Flujo

```
Usuario (SOP / Teacher) → POST /api/admin-requests
    → Crea EnsoAdminRequest { status: 'pending', sender_id, type, subject, body }
    ← 200 OK

Admin → GET /admin/dashboard
    ← Lista de solicitudes pendientes (últimas 20)

Admin → PATCH /api/admin-requests/{id}/status
    → Body: { status: 'resolved' | 'dismissed' }
    ← Estado actualizado
```

### Tabla `enso_admin_requests`

| Campo | Tipo | Descripción |
|---|---|---|
| `sender_id` | FK `enso_users` | Usuario que envía la solicitud |
| `type` | enum | `suggestion`, `create_user`, `modify_role`, `other` |
| `subject` | varchar(200) | Asunto de la solicitud |
| `body` | text | Descripción detallada |
| `status` | enum | `pending`, `resolved`, `dismissed` |

---

## 18. Sistema de derivaciones (Teacher → SOP)

Los tutores docentes pueden derivar alumnos al equipo de orientación mediante el sistema de referrals.

### Flujo
```
Teacher (MyStudents) → SlideOver lateral → POST /teacher/referrals
    → EnsoSopReferral { teacher_id, student_id, type, urgency, reason, status: 'pending' }

SOP Dashboard (tab "Derivaciones") → lista las últimas 20
SOP Cases/Referrals → historial completo paginado con filtros de estado

SOP → POST /sop/referrals/{id}/resolve  → status: 'resolved'
SOP → POST /sop/referrals/{id}/dismiss  → status: 'dismissed'
```

### Tipos de derivación
- `chat` — solicitar apertura de chat de orientación
- `appointment` — solicitar cita
- `general` — atención general

### Urgencia
- `normal` — procesamiento estándar
- `high` — resalto visual en el dashboard del SOP

---

## 19. Flujo de citas multidireccional

El sistema de citas acepta solicitudes desde múltiples orígenes, aplicando la lógica de edad y familiar automáticamente.

### Estados de cita
```
pending_family → el familiar debe aprobar (menor con familiar)
pending_sop    → el SOP debe confirmar el hueco (alumno o familiar solicita)
approved       → cita confirmada
rejected       → rechazada
```

### Matriz de flujos
| Origen | Flujo | Estado inicial |
|---|---|---|
| SOP crea cita | Directo o pending_family si menor | `approved` / `pending_family` |
| Alumno adulto solicita | SOP recibe notif. + Aceptar/Rechazar | `pending_sop` |
| Alumno menor solicita | Familiar debe aprobar primero | `pending_family` |
| Familiar solicita | SOP recibe notif. + Aceptar/Rechazar | `pending_sop` |

### Regla de edad y familiar
```
isMinor() = null → fecha de nacimiento desconocida → error 422 (bloquear)
isMinor() = true + sin familiar → error 422 (bloquear)
isMinor() = true + con familiar → pending_family (familiar aprueba)
isMinor() = false → approved (SOP) o pending_sop (alumno/familiar solicita)
```

---

## 20. Toast notifications (Sonner)

Sistema de feedback visual no bloqueante para todas las acciones del usuario.

### Arquitectura
- **Biblioteca**: Sonner (instalada como dependencia npm)
- **Wrapper**: `resources/js/lib/toast.ts` — wrapper DRY con 5 métodos (`success`, `error`, `warning`, `info`, `confirmDelete`)
- **Estilos**: CSS custom properties en `app.css` mapeadas a los tokens del design system
- **Placement**: `<Toaster position="top-center" richColors />` en `MainLayout` y `GamifiedLayout`

### confirmDelete
Reemplaza `window.confirm()` con un toast no bloqueante que incluye botón "Sí, eliminar" / "Cancelar". Permite al usuario deshacer accidentalmente sin bloquear el hilo principal.

---

## 21. Metodología de documentación: SDD con Claude (MCP-Docs)

Durante el desarrollo de ensō se ha aplicado de forma natural una metodología de **documentación continua asistida por IA**, que podríamos llamar **SDD** (Software Design Document) evolutivo o **MCP-Docs**.

### En qué consiste

La carpeta `/docs/` actúa como **fuente de verdad técnica viva**: no es documentación escrita al final del proyecto, sino un conjunto de documentos mantenidos y actualizados en paralelo al desarrollo. Claude Code actúa como arquitecto embebido que:

1. Lee el estado real del código (rutas, controladores, modelos, componentes React).
2. Detecta discrepancias entre el código y la documentación.
3. Actualiza los documentos para reflejar la realidad actual del sistema.
4. Propone mejoras de arquitectura y estructura basándose en el contexto documentado.

### Por qué funciona

A diferencia de la documentación tradicional (escrita una vez, desactualizada rápidamente), este enfoque convierte la documentación en un **artefacto de desarrollo activo**:

- Los documentos en `/docs/` sirven de contexto para Claude en cada sesión de desarrollo.
- Claude puede responder preguntas sobre el sistema con información precisa y verificable.
- La documentación se sincroniza con el código sin esfuerzo adicional del equipo.

### Archivos que componen el SDD de ensō

| Archivo | Rol en el SDD |
|---|---|
| `ARCHITECTURE.md` | Decisiones de arquitectura, flujos técnicos, convenciones |
| `MEMORY.md` | Guía de la memoria técnica (estructura del informe académico) |
| `ROLES.md` | Fuente de verdad del sistema RBAC |
| `Organization.md` | Metodología de organización del proyecto |
| `technical/ARCHITECTURE.md` | Decisiones de arquitectura, flujos técnicos, convenciones |
| `technical/DATABASE.md` | Schema completo de la base de datos |
| `technical/ROUTING.md` | Referencia de controladores y endpoints |
| `technical/EVENTS.md` | Sistema de eventos WebSocket y notificaciones |
| `technical/ROLES_PERMISSIONS.md` | RBAC, slugs y middleware |
| `technical/GAME_PLAY_FLOW.md` | Flujo técnico del motor de juegos |
| `technical/N8N.md` | Configuración del flujo de activación de cuentas |
| `functional/FLOWS.md` | Todos los flujos de usuario por rol |
| `functional/TUTOR_FLOW.md` | Flujo del familiar legal en detalle |
| `functional/SOP_GUIDE.md` | Guía de uso para el equipo de orientación |
| `functional/CONTEXT.md` | Contexto funcional completo del sistema |
| `MEMORY.md` | Guía de la memoria técnica (estructura del informe académico) |
| `Organization.md` | Metodología de organización del proyecto |

### Herramientas utilizadas

- **Claude Code** (CLI + extensión VSCode): asistente de desarrollo y documentación.
- **Linear**: gestión de tareas, ramas de git y seguimiento de issues.
- **Notion**: documentación de producto, planificación y memoria del equipo.
- **MCP** (Model Context Protocol): protocolo que permite a Claude acceder a herramientas externas y archivos del proyecto directamente desde la interfaz de desarrollo.
