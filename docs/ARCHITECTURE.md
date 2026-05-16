# ensō CRM — Arquitectura i decisions tècniques

> Document de referència per al lliurament del projecte. Conté les decisions d'arquitectura, l'estructura del codi i els fluxos principals del sistema.

---

## 1. Stack tecnològic

| Capa | Tecnologia | Versió |
|---|---|---|
| Back-end | Laravel (PHP) | 12.x / PHP 8.4 |
| Front-end | React + TypeScript | 19.x |
| SPA bridge | Inertia.js | 2.x |
| Base de dades | PostgreSQL | 16 |
| Estilos | Tailwind CSS | v4 |
| Build | Vite | 7.x |
| WebSockets | Laravel Reverb | — |
| Automatització | n8n (self-hosted) | latest |
| Infraestructura | Docker (PHP-FPM + Nginx + PostgreSQL + n8n) | — |

---

## 2. Arquitectura: Monòlit amb Inertia.js

ensō utilitza una arquitectura **monolítica** on Laravel gestiona totes les rutes i la lògica de negoci. Inertia.js actua com a capa de transport entre el servidor i el client, eliminant la necessitat d'una API REST separada per a les pàgines.

```
Navegador (React + Inertia client)
        │
        │  Primera càrrega: HTML complet + bundle JS
        │  Navegacions posteriors: XHR parcial (JSON)
        ▼
Laravel Controller
        │
        │  return Inertia::render('Pages/Component', $props)
        ▼
PostgreSQL (Eloquent ORM)
```

**Quan un controlador rep una petició Inertia:**
1. Detecta la capçalera `X-Inertia: true`
2. Retorna `{ component: 'Admin/Dashboard', props: {...} }` com a JSON
3. Inertia al client actualitza únicament el component, sense recarregar la pàgina

**Quan un controlador rep una petició normal (navegació directa):**
1. Retorna l'HTML complet amb el bundle JS incrustado
2. Inertia hidrata el component React corresponent

Les crides asíncrones (SlideOvers, cercadors, AsyncSelect) usen endpoints JSON sota `/api/*` sense passar per Inertia.

---

## 3. Comunicació en temps real (WebSockets)

Laravel Reverb gestiona els canals WebSocket. El client usa `window.Echo` (Laravel Echo + Pusher JS).

### Canals registrats

| Canal | Tipus | Escolta |
|---|---|---|
| `notifications.user.{userId}` | Privat | Cites aprovades/rebutjades |
| `notifications.user.{userId}` | Privat | Missatges de xat (tutor) |
| `sop.inbox` | Privat | Canvis d'estat de sol·licituds de xat (SOP/admin) |

### Flux de notificació
```
Acció al servidor (ex: cita aprovada)
        ↓
Event Laravel → Reverb broadcast
        ↓
Canal privat WebSocket
        ↓
Header.tsx (listener) → setRealtimeNotifs()
        ↓
Dropdown de notificacions actualitzat sense recàrrega
```

---

## 4. Estructura del codi

### Back-end (`app/`)

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Admin/          ← Controladors del rol admin
│   │   ├── Sop/            ← Controladors del rol SOP
│   │   ├── Teacher/        ← Controladors del rol teacher
│   │   ├── Student/        ← Controladors del rol student
│   │   ├── Family/         ← Controladors del rol tutor
│   │   ├── Shared/         ← Controladors compartits (Inbox)
│   │   ├── Api/            ← Endpoints JSON (SlideOvers, cercadors)
│   │   └── AuthController  ← Login local + OAuth Azure
│   └── Middleware/
│       ├── HandleInertiaRequests   ← Comparteix auth.user a totes les pàgines
│       ├── CheckEnsoRole           ← middleware('role:X')
│       └── CheckEnsoSlug           ← middleware('slug:X')
└── Models/
    ├── EnsoUser            ← Usuari del CRM (activeRole, dashboardPath)
    ├── EnsoRole            ← Rol immutable (admin, sop, teacher, student, tutor)
    ├── EnsoSlug            ← Permís granular
    ├── EnsoGroup           ← Grup (manual)
    ├── AdGroup             ← Grup d'Azure AD (sincronitzat)
    ├── EnsoGame            ← Joc cognitiu
    ├── EnsoCollection      ← Col·lecció de jocs
    ├── EnsoCollectionGame  ← Joc dins col·lecció + paràmetres
    ├── EnsoGameSession     ← Resultat d'una partida
    ├── EnsoSopTracking     ← Notes de seguiment del SOP
    ├── EnsoAppointment     ← Cita
    ├── EnsoMessage         ← Missatge intern
    └── EnsoFile            ← Fitxer adjunt
```

### Front-end (`resources/js/`)

```
resources/js/
├── Pages/
│   ├── Admin/              ← Dashboard, Users, Groups, Roles, Files, Settings
│   ├── Sop/                ← Dashboard, Calendar, Cases, Chat
│   ├── Teacher/            ← Dashboard, MyClass
│   ├── Student/            ← Dashboard (reproductor de jocs), MySpace
│   ├── Tutor/              ← Dashboard
│   ├── Auth/               ← Login
│   └── Shared/             ← Exercises, Collections, CollectionEdit, Inbox
├── Components/
│   ├── ui/                 ← Àtoms: Button, Badge, Avatar, Card, Table, SlideOver…
│   ├── shared/             ← Compostos transversals: SearchBar, Pagination, GameCard…
│   ├── modules/            ← Blocs funcionals: Play, Calendar, RiskAlertsTable…
│   ├── games/              ← Jocs per categoria + registry.tsx (slug → component)
│   │   ├── attention/      ← Go/No-Go, Stop Signal, Sustained/Visual/Auditory Attention
│   │   ├── memory/         ← Visual Memory, Reverse Sequence
│   │   ├── planning/       ← Tower of Hanoi, Trail Making, Logical Sequences, Hidden Rule
│   │   ├── language/       ← Known Words, Lexical Decision, Words Box, Phonological Awareness
│   │   ├── visuospatial/   ← Ubongo, Overlapped Figures, Visual Search, Color Discrimination
│   │   └── musicals/       ← Melodic Sequence, Rhythm Memory
│   └── layout/             ← Header (WebSocket subscriptions), SideBar
├── Layouts/
│   ├── MainLayout.tsx      ← Layout staff (sidebar + header persistent)
│   └── GamifiedLayout.tsx  ← Layout alumne/tutor (capçalera simplificada)
└── types.ts                ← PageProps, UpcomingNotification, ActionNotification…
```

---

## 5. Sistema de rols i permisos (RBAC)

### Rols del sistema (immutables)

| Rol | Dashboard | Accés |
|---|---|---|
| `admin` | `/admin/dashboard` | Gestió completa del sistema |
| `sop` | `/sop/dashboard` | Orientació, seguiments, chat, alertes |
| `teacher` | `/teacher/dashboard` | Les seves classes i alumnes |
| `student` | `/student/dashboard` | Jocs gamificats, xat SOP |
| `tutor` | `/family/dashboard` | Progrés del fill, aprovació de sol·licituds |

### Resolució de rol (`EnsoUser::activeRole()`)

El sistema avalua tres nivells en ordre de prioritat; el primer que aplica guanya:

```
Nivell 1 (màxima prioritat) → Assignació directa a l'usuari
        enso_roles_assignations (enso_user_id → role_id)

Nivell 2 → Assignació via grup Enso
        enso_roles_group_assignations (enso_group_id → role_id)

Nivell 3 → Assignació via grup d'Azure AD
        enso_roles_ad_group_assignations (ad_group_id → role_id)

Fallback → Rol 'student' per defecte
```

### Permisos (slugs)

Cada rol té associat un conjunt de slugs. Els middlewares de Laravel validen l'accés:

```php
// A routes/web.php
Route::middleware(['auth', 'role:sop', 'slug:support.manage'])->group(...)
```

Els slugs principals per rol:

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

## 6. Autenticació (Microsoft OAuth / Azure AD)

### Flux per a usuaris de Monlau (`source = 'ad'`)

```
Usuari clica "Entrar amb Microsoft"
        ↓
GET /auth/azure → Redirect Azure OAuth (Laravel Socialite)
        ↓
Usuari s'autentica a Microsoft
        ↓
GET /auth/azure/callback (AuthController)
        ↓
1. Socialite → perfil (email, nom, azure_id)
2. Upsert EnsoUser (source='ad', external_user_id → users.id)
3. Microsoft Graph API → GET /me/memberOf → grups AD
4. Upsert ad_groups + sync enso_user_ad_groups
5. Propagar a enso_groups via enso_groups_ad
6. activeRole() → rol resolt en 3 nivells
        ↓
Redirect → dashboardPath() (ex: /sop/dashboard)
```

### Flux per a usuaris locals (`source = 'local'`)

```
POST /login (email + contrasenya)
        ↓
Auth::attempt() sobre enso_users
        ↓
Session::regenerate()
        ↓
Redirect → dashboardPath()
```

---

## 7. Flux de joc (reproductor `Play.tsx`)

### Dos modes d'execució

**Mode component React (joc natiu):**
- El joc té un `slug` registrat a `registry.tsx`
- `Play.tsx` renderitza el component directament amb els `params` de configuració
- El joc crida `onGameComplete({ numErrors, duration, detail })` en finalitzar

**Mode iframe (joc extern):**
- El slug no és al registry o és `undefined`
- `Play.tsx` renderitza `<iframe src={gamePath}>`
- El joc extern emet `window.parent.postMessage({ type: 'enso:game:result', numErrors, duration }, '*')`
- `Play.tsx` escolta `window.addEventListener('message', ...)` i recull el resultat

### Flux complet

```
SOP crea Col·lecció
        └── Afegeix jocs amb params (min/max errors, temps, xp, risk_rules)
        └── Assigna la col·lecció a grups o alumnes individuals
                ↓
Alumne accedeix al dashboard → DashboardController
        └── Calcula jocs pendents (col·leccions assignades − sessions jugades)
        └── Retorna pendingGames[]
                ↓
Alumne prem "Jugar" → Play.tsx s'obre en pantalla completa
        └── resolveGame(slug) → GAME_REGISTRY
                ├── Registrat → renderitza component React
                └── No registrat → renderitza <iframe>
                ↓
Joc finalitza → onGameComplete / postMessage
                ↓
POST /student/game/{collectionGameId}/result
        └── Valida numErrors i duration
        └── Crea EnsoGameSession
        └── Avalua risk_rules → genera alertes automàtiques
                ↓
Inertia back() → Dashboard refresca (joc desapareix de pendents)
```

---

## 8. Col·leccions i paràmetres de joc

Cada joc dins d'una col·lecció té paràmetres individuals configurats pel SOP:

| Camp | Tipus | Funció |
|---|---|---|
| `min_errors` / `max_errors` | int | Rang d'errors esperat |
| `min_time` / `max_time` | int (ms) | Rang de durada esperat |
| `xp` | int | Punts d'experiència que guanya l'alumne |
| `risk_rules` | JSON | Regles d'alerta: `{ level, minTime, maxTime, minErrors, maxErrors }` |

Les `risk_rules` s'avaluen automàticament en finalitzar cada sessió. Si els valors cauen en un rang definit, el sistema genera una alerta visible al SOP.

---

## 9. Model de dades (entitats principals)

```
enso_users ──────────────────────── Usuaris del CRM
    ├── enso_roles_assignations     Assignació directa de rol
    ├── enso_users_groups           Membre de grup Enso
    ├── enso_user_ad_groups         Membre de grup AD (sincronitzat)
    ├── enso_sop_tracking           Notes de seguiment (SOP)
    ├── enso_student_moods          Estat d'ànim diari
    ├── enso_game_sessions          Resultats de partides
    ├── enso_appointments           Cites
    ├── enso_messages               Missatges enviats
    ├── enso_files                  Fitxers adjunts
    └── enso_support_requests       Sol·licituds de xat amb el SOP

enso_groups ─────────────────────── Grups manuals
    ├── enso_users_groups           Membres directes
    ├── enso_groups_ad              Grups AD inclosos
    ├── enso_group_teachers         Professors assignats
    └── enso_collections_groups     Col·leccions assignades

enso_collections ────────────────── Col·leccions de jocs
    ├── enso_collections_games      Joc + paràmetres + risk_rules
    ├── enso_collections_groups     Assignació a grups
    └── enso_users_collections      Assignació individual

enso_games ──────────────────────── Catàleg de jocs
    ├── category_id                 Categoria cognitiva
    ├── slug                        Identificador per al GAME_REGISTRY
    └── path                        URL de fallback (mode iframe)
```

---

## 10. Convencions de codi

### Back-end
- Controladors de pàgina → `Inertia::render('Rol/Pàgina', $props)`
- Controladors d'API → `response()->json([...])`
- Paginació → shape sempre `{ currentPage, totalItems, pageSize }`
- Queries PostgreSQL → sempre `ILIKE` (insensible a majúscules)

### Front-end
- Alias `@/` → `resources/js/`
- No cal `import React` (JSX transform automàtic React 17+)
- Crides Inertia: `router.get/post/put/delete(url, data)`
- Tailwind v4 sense fitxer de configuració (`@tailwindcss/vite`)
- Variables de disseny semàntiques: `bg-bg-card`, `text-text-main`, `bg-brand-surface`…

### Afegir un nou joc
1. Crear el component a `resources/js/Components/games/{categoria}/NomJoc.tsx`
2. El component ha d'acceptar `GameComponentProps` i cridar `onGameComplete(result)`
3. Registrar-lo a `registry.tsx`: `'slug-del-joc': NomJoc`
4. Afegir el registre a `enso_games` amb el mateix `slug`

---

## 11. Flux de comunicació i notificacions (Tutor, Alumne, SOP)

### Model de dades

**`enso_support_requests`** — Sol·licituds de xat entre alumne i SOP

| Camp | Tipus | Descripció |
|---|---|---|
| `id` | bigint PK | |
| `student_id` | FK `enso_users` | Alumne que sol·licita o rep la sol·licitud |
| `sop_id` | FK nullable `enso_users` | SOP assignat (s'assigna en entrar al xat) |
| `requested_by` | `student` \| `sop` | Qui va iniciar la sol·licitud |
| `status` | `pending_tutor` \| `approved` \| `rejected` \| `closed` | Estat del flux |

**`enso_chat_messages`** — Missatges d'una conversació de suport

| Camp | Tipus | Descripció |
|---|---|---|
| `support_request_id` | FK `enso_support_requests` | Conversació a la qual pertany |
| `sender_id` | FK `enso_users` | Qui envia el missatge |
| `content` | text | Contingut del missatge |
| `sent_at` | timestamp | Moment d'enviament |

**`enso_appointments`** — Cites SOP ↔ Alumne (camps rellevants afegits)

| Camp | Tipus | Descripció |
|---|---|---|
| `student_id` | FK nullable `enso_users` | Alumne al qual va dirigida |
| `sop_id` | FK nullable `enso_users` | SOP que la va crear |
| `status` | `pending_tutor` \| `approved` \| `rejected` | Estat d'aprovació |

> Les cites amb un alumne que **té tutor** es creen amb `status = 'pending_tutor'`. Les cites internes del SOP o amb alumnes sense tutor es creen directament amb `status = 'approved'`.

---

### Flux: Xat alumne ↔ SOP

```
[Prerequisit] L'alumne ha de tenir tutor legal assignat

Alumne (MySpace) → POST /student/support-request
    → crea EnsoSupportRequest { status: pending_tutor }
    → broadcast(SupportRequestUpdated) → sop.inbox
    ← SOP veu la nova conversa en temps real sense recarregar

Tutor (Dashboard) aprova → POST /family/chat-requests/{id}/approve
    → status → approved
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP: inbox actualitzat; campana verda

Tutor rebutja → POST /family/chat-requests/{id}/reject
    → status → rejected
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP: campana groga "Xat rebutjat pel tutor"

Xat actiu (status = approved):
  Alumne envia: POST /student/support-request/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}
      → broadcast(StudentSentMessage) → notifications.user.{tutor_id}
  SOP envia: POST /sop/chat/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}

Tancament:
  POST /sop/chat/{id}/close  o  POST /student/support-request/{id}/close
      → status → closed
      → broadcast(SupportRequestUpdated) → sop.inbox
```

---

### Flux: Sessió SOP → Alumne (cites)

```
SOP (Calendari) crea cita amb alumne com a assistent
    → CalendarController comprova si l'alumne té tutor
    → Té tutor:     EnsoAppointment { status: pending_tutor }
    → No té tutor:  EnsoAppointment { status: approved }

Tutor aprova → POST /family/sessions/{id}/approve
    → status → approved
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP: campana verda + calendari recarrega dades (router.reload)

Tutor rebutja → POST /family/sessions/{id}/reject
    → status → rejected
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP: campana vermella + badge warning al calendari
    ← Slide-over en mode lectura: banner "Sessió rebutjada pel tutor"
```

---

### Canals WebSocket i events

| Canal | Tipus | Subscriptors |
|---|---|---|
| `private-chat.{support_request_id}` | Privat | SOP, admin, alumne propietari |
| `private-notifications.user.{user_id}` | Privat | El propi usuari |
| `private-sop.inbox` | Privat | SOP i admin |

| Event | Canal(s) | Payload clau |
|---|---|---|
| `ChatMessageSent` | `chat.{id}` | Dades del missatge |
| `StudentSentMessage` | `notifications.user.{tutor_id}` | `{ studentName }` |
| `SupportRequestUpdated` | `sop.inbox` + `notifications.user.{student_id}` | `{ conversation, tutorName }` |
| `AppointmentUpdated` | `notifications.user.{sop_id}` | `{ id, title, status, tutorName, dateLabel }` |

### Comportament del inbox SOP en temps real

`Sop/Chat.tsx` manté la llista de converses en estat local (`useState`). En rebre `SupportRequestUpdated`:
- Si la conversa ja existeix → es mou al principi amb l'estat actualitzat
- Si és nova → s'insereix al principi
- El panell dret (`liveActive`) deriva l'estat de la llista → reflecteix el canvi al moment

Si l'alumne tanca el xat mentre el SOP el té obert, el panell passa a "Tancat" i l'input es desactiva en qüestió de segons.

### Restriccions: alumne sense tutor

| Context | Comportament |
|---|---|
| `Student/MySpace` (status `none`) | Mostra `NoTutorScreen`; no hi ha botó de sol·licitud |
| `POST /student/support-request` | `abort_unless(tutors()->exists(), 422)` |
| Creació de cita al calendari | Si l'alumne no té tutor → `status = 'approved'` directament |

---

## 12. Creació d'usuaris locals i flux d'activació (n8n)

Els usuaris locals (psicòlogues externes, usuaris no vinculats a Azure AD) es creen manualment per l'admin i activen el compte via un enllaç enviat per correu. L'enviament del correu s'externalitza a **n8n** (plataforma d'automatització self-hosted), que actua com a servei d'enviament d'emails SMTP sense exposar credencials al CRM.

### Arquitectura del flux

```
Admin → POST /admin/users
        │
        ├── Crea EnsoUser { source: 'local', status: 'pending', password: null }
        ├── Crea EnsoRoleAssignation
        └── ActivationService::createActivationFlow($user)
                │
                ├── Genera token aleatori de 64 chars (únic a BD)
                ├── activation_expires_at = now() + 48h
                └── HTTP POST → n8n webhook (N8N_ACTIVATION_WEBHOOK)
                        │
                        ├── Payload: { email, name, activation_url }
                        └── n8n envia email SMTP amb plantilla HTML en castellà
                                └── "Activa tu cuenta ENSÔ — [botó activació]"
```

```
Usuari rep email → GET /activate/{token}
        │
        ├── ActivationController::showForm()
        │       ├── Valida: token existeix + no caducat (activation_expires_at)
        │       ├── OK → renderitza SetPassword.tsx
        │       └── KO → renderitza Activation/Error.tsx
        │
Usuari introdueix contrasenya → POST /activate/{token}
        └── ActivationController::activate()
                ├── Valida: min 8 chars, confirmat
                ├── Desa password (hash bcrypt)
                ├── Esborra activation_token + activation_expires_at
                ├── status = 'active', email_verified_at = now()
                └── Redirect → /login (amb missatge d'èxit)
```

### Camps d'activació a `enso_users`

| Camp | Tipus | Descripció |
|---|---|---|
| `source` | `'local'` \| `'ad'` | Origen de l'usuari |
| `status` | `'pending'` \| `'active'` \| `'inactive'` | `'pending'` fins a l'activació |
| `password` | string nullable | `null` fins que l'usuari activa el compte |
| `activation_token` | string(64) unique nullable | Token d'activació d'un sol ús |
| `activation_expires_at` | timestamp nullable | Caducitat: 48 hores des de la creació |
| `email_verified_at` | timestamp nullable | S'estableix en completar l'activació |

### Integració n8n

n8n s'executa com a contenidor Docker (port `5678`) i exposa un webhook via HTTP POST. El CRM hi envia una petició HTTP des de `ActivationService` amb el payload `{ email, name, activation_url }`. n8n gestiona la connexió SMTP i retorna `{ status: "ok" }`.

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

L'enviament del correu **no falla la creació de l'usuari**: si el webhook no respon, l'usuari queda creat amb `status = 'pending'` i l'admin pot re-enviar l'activació manualment.

### Pàgines front-end

| Pàgina | Ruta | Component |
|---|---|---|
| Formulari creació usuari | `GET /admin/users/create` | `Admin/Directory/UsersCreate.tsx` |
| Establir contrasenya | `GET /activate/{token}` | `Auth/Activation/SetPassword.tsx` |
| Token invàlid / caducat | `GET /activate/{token}` (error) | `Auth/Activation/Error.tsx` |

### Rutes

| Mètode | URL | Controlador | Middleware |
|---|---|---|---|
| `GET` | `/admin/users/create` | `Admin\UsersController@create` | `auth`, `role:admin` |
| `POST` | `/admin/users` | `Admin\UsersController@store` | `auth`, `role:admin` |
| `GET` | `/activate/{token}` | `Auth\ActivationController@showForm` | `guest` |
| `POST` | `/activate/{token}` | `Auth\ActivationController@activate` | `guest` |
