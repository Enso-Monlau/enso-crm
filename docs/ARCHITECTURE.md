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

Laravel Reverb gestiona los canales WebSocket. El cliente usa `window.Echo` (Laravel Echo + Pusher JS).

### Canales registrados

| Canal | Tipo | Escucha |
|---|---|---|
| `notifications.user.{userId}` | Privado | Citas aprobadas/rechazadas |
| `notifications.user.{userId}` | Privado | Mensajes de chat (tutor) |
| `sop.inbox` | Privado | Cambios de estado de solicitudes de chat (SOP/admin) |

### Flujo de notificación
```
Acción en el servidor (ej: cita aprobada)
        ↓
Event Laravel → Reverb broadcast
        ↓
Canal privado WebSocket
        ↓
Header.tsx (listener) → setRealtimeNotifs()
        ↓
Dropdown de notificaciones actualizado sin recarga
```

---

## 4. Estructura del código

### Back-end (`app/`)

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Admin/          ← Controladores del rol admin
│   │   ├── Sop/            ← Controladores del rol SOP
│   │   ├── Teacher/        ← Controladores del rol teacher
│   │   ├── Student/        ← Controladores del rol student
│   │   ├── Family/         ← Controladores del rol tutor
│   │   ├── Shared/         ← Controladores compartidos (Inbox)
│   │   ├── Api/            ← Endpoints JSON (SlideOvers, buscadores)
│   │   └── AuthController  ← Login local + OAuth Azure
│   └── Middleware/
│       ├── HandleInertiaRequests   ← Comparte auth.user en todas las páginas
│       ├── CheckEnsoRole           ← middleware('role:X')
│       └── CheckEnsoSlug           ← middleware('slug:X')
└── Models/
    ├── EnsoUser            ← Usuario del CRM (activeRole, dashboardPath)
    ├── EnsoRole            ← Rol inmutable (admin, sop, teacher, student, tutor)
    ├── EnsoSlug            ← Permiso granular
    ├── EnsoGroup           ← Grupo (manual)
    ├── AdGroup             ← Grupo de Azure AD (sincronizado)
    ├── EnsoGame            ← Juego cognitivo
    ├── EnsoCollection      ← Colección de juegos
    ├── EnsoCollectionGame  ← Juego dentro de colección + parámetros
    ├── EnsoGameSession     ← Resultado de una partida
    ├── EnsoSopTracking     ← Notas de seguimiento del SOP
    ├── EnsoAppointment     ← Cita
    ├── EnsoMessage         ← Mensaje interno
    └── EnsoFile            ← Archivo adjunto
```

### Front-end (`resources/js/`)

```
resources/js/
├── Pages/
│   ├── Admin/              ← Dashboard, Users, Groups, Roles, Files, Settings
│   ├── Sop/                ← Dashboard, Calendar, Cases, Chat
│   ├── Teacher/            ← Dashboard, MyClass
│   ├── Student/            ← Dashboard (reproductor de juegos), MySpace
│   ├── Tutor/              ← Dashboard
│   ├── Auth/               ← Login
│   └── Shared/             ← Exercises, Collections, CollectionEdit, Inbox
├── Components/
│   ├── ui/                 ← Átomos: Button, Badge, Avatar, Card, Table, SlideOver…
│   ├── shared/             ← Compuestos transversales: SearchBar, Pagination, GameCard…
│   ├── modules/            ← Bloques funcionales: Play, Calendar, RiskAlertsTable…
│   ├── games/              ← Juegos por categoría + registry.tsx (slug → componente)
│   │   ├── attention/      ← Go/No-Go, Stop Signal, Sustained/Visual/Auditory Attention
│   │   ├── memory/         ← Visual Memory, Reverse Sequence
│   │   ├── planning/       ← Tower of Hanoi, Trail Making, Logical Sequences, Hidden Rule
│   │   ├── language/       ← Known Words, Lexical Decision, Words Box, Phonological Awareness
│   │   ├── visuospatial/   ← Ubongo, Overlapped Figures, Visual Search, Color Discrimination
│   │   └── musicals/       ← Melodic Sequence, Rhythm Memory
│   └── layout/             ← Header (WebSocket subscriptions), SideBar
├── Layouts/
│   ├── MainLayout.tsx      ← Layout staff (sidebar + header persistente)
│   └── GamifiedLayout.tsx  ← Layout alumno/tutor (cabecera simplificada)
└── types.ts                ← PageProps, UpcomingNotification, ActionNotification…
```

---

## 5. Sistema de roles y permisos (RBAC)

### Roles del sistema (inmutables)

| Rol | Dashboard | Acceso |
|---|---|---|
| `admin` | `/admin/dashboard` | Gestión completa del sistema |
| `sop` | `/sop/dashboard` | Orientación, seguimientos, chat, alertas |
| `teacher` | `/teacher/dashboard` | Sus clases y alumnos |
| `student` | `/student/dashboard` | Juegos gamificados, chat SOP |
| `tutor` | `/family/dashboard` | Progreso del hijo, aprobación de solicitudes |

### Resolución de rol (`EnsoUser::activeRole()`)

El sistema evalúa tres niveles en orden de prioridad; el primero que aplica gana:

```
Nivel 1 (máxima prioridad) → Asignación directa al usuario
        enso_roles_assignations (enso_user_id → role_id)

Nivel 2 → Asignación vía grupo Enso
        enso_roles_group_assignations (enso_group_id → role_id)

Nivel 3 → Asignación vía grupo de Azure AD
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

| Slug | admin | sop | teacher | student | tutor |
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

## 6. Autenticación (Microsoft OAuth / Azure AD)

### Flujo para usuarios de Monlau (`source = 'ad'`)

```
Usuario hace clic en "Entrar con Microsoft"
        ↓
GET /auth/azure → Redirect Azure OAuth (Laravel Socialite)
        ↓
Usuario se autentica en Microsoft
        ↓
GET /auth/azure/callback (AuthController)
        ↓
1. Socialite → perfil (email, nombre, azure_id)
2. Upsert EnsoUser (source='ad', external_user_id → users.id)
3. Microsoft Graph API → GET /me/memberOf → grupos AD
4. Upsert ad_groups + sync enso_user_ad_groups
5. Propagar a enso_groups vía enso_groups_ad
6. activeRole() → rol resuelto en 3 niveles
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
- Alias `@/` → `resources/js/`
- No es necesario `import React` (JSX transform automático React 17+)
- Llamadas Inertia: `router.get/post/put/delete(url, data)`
- Tailwind v4 sin archivo de configuración (`@tailwindcss/vite`)
- Variables de diseño semánticas: `bg-bg-card`, `text-text-main`, `bg-brand-surface`…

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
| `status` | `pending_tutor` \| `approved` \| `rejected` \| `closed` | Estado del flujo |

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
| `status` | `pending_tutor` \| `approved` \| `rejected` | Estado de aprobación |

> Las citas con un alumno que **tiene tutor** se crean con `status = 'pending_tutor'`. Las citas internas del SOP o con alumnos sin tutor se crean directamente con `status = 'approved'`.

---

### Flujo: Chat alumno ↔ SOP

```
[Prerequisito] El alumno debe tener tutor legal asignado

Alumno (MySpace) → POST /student/support-request
    → crea EnsoSupportRequest { status: pending_tutor }
    → broadcast(SupportRequestUpdated) → sop.inbox
    ← SOP ve la nueva conversación en tiempo real sin recargar

Tutor (Dashboard) aprueba → POST /family/chat-requests/{id}/approve
    → status → approved
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP: inbox actualizado; campana verde

Tutor rechaza → POST /family/chat-requests/{id}/reject
    → status → rejected
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP: campana amarilla "Chat rechazado por el tutor"

Chat activo (status = approved):
  Alumno envía: POST /student/support-request/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}
      → broadcast(StudentSentMessage) → notifications.user.{tutor_id}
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
    → CalendarController comprueba si el alumno tiene tutor
    → Tiene tutor:    EnsoAppointment { status: pending_tutor }
    → No tiene tutor: EnsoAppointment { status: approved }

Tutor aprueba → POST /family/sessions/{id}/approve
    → status → approved
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP: campana verde + calendario recarga datos (router.reload)

Tutor rechaza → POST /family/sessions/{id}/reject
    → status → rejected
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP: campana roja + badge warning en el calendario
    ← Slide-over en modo lectura: banner "Sesión rechazada por el tutor"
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
| `StudentSentMessage` | `notifications.user.{tutor_id}` | `{ studentName }` |
| `SupportRequestUpdated` | `sop.inbox` + `notifications.user.{student_id}` | `{ conversation, tutorName }` |
| `AppointmentUpdated` | `notifications.user.{sop_id}` | `{ id, title, status, tutorName, dateLabel }` |

### Comportamiento del inbox SOP en tiempo real

`Sop/Chat.tsx` mantiene la lista de conversaciones en estado local (`useState`). Al recibir `SupportRequestUpdated`:
- Si la conversación ya existe → se mueve al principio con el estado actualizado
- Si es nueva → se inserta al principio
- El panel derecho (`liveActive`) deriva el estado de la lista → refleja el cambio al instante

Si el alumno cierra el chat mientras el SOP lo tiene abierto, el panel pasa a "Cerrado" y el input se desactiva en cuestión de segundos.

### Restricciones: alumno sin tutor

| Contexto | Comportamiento |
|---|---|
| `Student/MySpace` (status `none`) | Muestra `NoTutorScreen`; no hay botón de solicitud |
| `POST /student/support-request` | `abort_unless(tutors()->exists(), 422)` |
| Creación de cita en el calendario | Si el alumno no tiene tutor → `status = 'approved'` directamente |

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
├── shared/      ← Compuestos: SearchBar, Pagination, GameCard, UserAvatar…
│                   Combinan átomos. Reutilizables entre roles.
└── modules/     ← Bloques funcionales: Play, Calendar, RiskAlertsTable, AdminRequestForm…
                    Tienen lógica de dominio. Específicos de un flujo.
```

La dirección de dependencia es estricta: `modules/` puede importar de `shared/` y `ui/`; `shared/` puede importar de `ui/`; nunca al revés.

### Layouts diferenciados por rol

| Layout | Roles | Características |
|---|---|---|
| `MainLayout.tsx` | admin, sop, teacher | Sidebar colapsable + header con notificaciones persistentes |
| `GamifiedLayout.tsx` | student, tutor | Cabecera simplificada, sin sidebar, fondo de juego |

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
