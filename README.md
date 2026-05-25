# ensō CRM

CRM interno para el **equipo de orientación (SOP) y psicólogas** del centro educativo Monlau. Centraliza el acompañamiento del alumnado a nivel cognitivo, emocional y educativo: juegos cognitivos, seguimientos, comunicación, citas y generación de indicadores de riesgo.

> ensō **no diagnostica**. Genera indicadores que ayudan al equipo profesional a tomar decisiones.

---

## Stack tecnológico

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

Dependencias frontend destacadas: `lucide-react`, `zod`, `i18next`, `uuid`.

---

## Puesta en marcha

### Requisitos previos

- Docker y Docker Compose
- Node.js 20+
- Make (opcional pero recomendado)

### Instalación completa

```bash
# Clonar el repositorio
git clone <repo-url>
cd enso-crm

# Copiar variables de entorno
cp .env.example .env

# Instalar todo (backend + frontend + levantar contenedores)
make install
```

### Arrancar en desarrollo

```bash
make start
# Levanta los contenedores Docker y arranca Vite en modo watch
# → http://localhost:8000
```

### Comandos disponibles

```bash
make install    # Instalación completa (backend + frontend)
make start      # Arranca backend (Docker) + Vite dev server
make stop       # Detiene los contenedores
make migrate    # Ejecuta migraciones de Laravel
make bash       # Accede al contenedor app (shell)
make logs       # Logs en tiempo real del backend
make reset-db   # Resetea la BD y re-ejecuta estructura + migraciones
```

### Sin Make

```bash
# Backend
docker compose up -d --build
docker compose exec app composer install
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate

# Frontend
npm install
npm run dev

# WebSockets (necesario para chat y notificaciones en tiempo real)
php artisan reverb:start

# Worker de colas (necesario para ensō·Insight y ensō·Report)
php artisan queue:work
```

### Puertos

| Servicio | Puerto local |
|---|---|
| Aplicación web (Nginx) | `8000` |
| PostgreSQL | `5433` |
| n8n (automatización / email) | `5678` |
| Laravel Reverb (WebSockets) | `8080` |

### Credenciales por defecto (Docker)

```
DB_DATABASE=enso
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5433
```

---

## Arquitectura

Inertia.js conecta Laravel y React como una **única aplicación sin API REST** para las páginas. El back-end devuelve componentes React con props tipados mediante `Inertia::render()`. Las llamadas asíncronas (SlideOvers, búsquedas, AsyncSelect) sí usan endpoints JSON bajo `/api/*`.

```
Navegador
  └── React (Inertia client)
        ↕ Inertia protocol (XHR + JSON)
  Laravel controller
        └── Inertia::render('Pages/Component', $props)
              └── PostgreSQL (Eloquent ORM)
```

Los **juegos cognitivos** son aplicaciones React independientes embebidas en el CRM. Al terminar, el juego reporta los resultados mediante el callback `onGameComplete`:

```js
// Modo componente React (juego nativo en registry.tsx):
onGameComplete({ numErrors: number, duration: number, detail?: any[] })

// Modo iframe (juego externo — fallback):
window.parent.postMessage({ type: 'enso:game:result', numErrors, duration }, '*')
```

---

## Estructura del proyecto

```
enso-crm/
├── app/
│   ├── Http/
│   │   ├── Controllers/        ← Controladores por rol (Admin/, Sop/, Teacher/, Student/, Family/, Api/)
│   │   │   └── Concerns/       ← LoadsStudentReport (lógica compartida de informes)
│   │   └── Middleware/         ← HandleInertiaRequests, CheckEnsoRole, CheckEnsoSlug
│   ├── Events/                 ← Eventos WebSocket (ChatMessageSent, SupportRequestUpdated…)
│   └── Models/                 ← Modelos Eloquent (EnsoUser, EnsoGame, EnsoCollection…)
├── database/
│   └── migrations/             ← Migraciones de Laravel (orden cronológico)
├── docker/                     ← Configuración PHP-FPM, Nginx, PostgreSQL
├── docs/
│   ├── ARCHITECTURE.md         ← Arquitectura completa y decisiones técnicas
│   ├── MEMORY.md               ← Guía de la memoria técnica (estructura del TFG/informe)
│   ├── ROLES.md                ← RBAC: roles, slugs, mapa de rutas
│   ├── Organization.md         ← Metodología de organización: Linear, Notion, SDD
│   └── internal/               ← Documentación de referencia para desarrollo
├── n8n/
│   └── workflows/              ← Workflows exportados de n8n (JSON)
├── resources/
│   └── js/
│       ├── Pages/              ← Páginas Inertia (React) organizadas por rol
│       │   ├── Admin/
│       │   ├── Auth/
│       │   ├── Sop/
│       │   ├── Student/
│       │   ├── Teacher/
│       │   └── Family/
│       ├── Components/
│       │   ├── games/          ← 22 juegos en 6 dominios + registry.tsx
│       │   ├── modules/        ← Bloques funcionales (Play, Calendar, Chat…)
│       │   ├── shared/         ← Componentes reutilizables entre roles
│       │   └── ui/             ← Primitivos de UI (Button, Card, Badge, Input…)
│       └── Layouts/            ← MainLayout (staff) + GamifiedLayout (alumno/familiar)
├── routes/
│   └── web.php                 ← Definición de todas las rutas
├── Makefile
├── docker-compose.yml
├── vite.config.ts
└── tsconfig.json
```

---

## Roles de usuario

El sistema tiene **5 roles fijos** (no se pueden crear más, pero sus permisos/slugs sí son configurables):

| Rol | Acceso | Dashboard |
|---|---|---|
| `admin` | Gestión completa: usuarios, grupos, roles, informes, settings | `/admin/dashboard` |
| `sop` | Orientación: alumnos, seguimientos, chat, calendario, colecciones | `/sop/dashboard` |
| `teacher` | Docente: ver sus clases y alumnos, ejercicios y colecciones | `/teacher/dashboard` |
| `student` | Alumno: jugar, ver actividad, chat con SOP | `/student/dashboard` |
| `family` | Familiar legal: ver datos del alumno, aprobar/rechazar solicitudes de chat y citas | `/family/dashboard` |

### Autenticación

- **Usuarios locales** (`source = 'local'`): email + contraseña → `POST /login`
- **Usuarios Monlau** (`source = 'ad'`): Microsoft OAuth vía Laravel Socialite → `GET /auth/microsoft`

El callback de Microsoft ejecuta en cada login: upsert de `enso_users`, sincronización de grupos AD via Microsoft Graph API, propagación a `enso_groups`, y resolución de rol en 3 niveles. La redirección post-login es automática según el rol.

### Asignación de roles (3 niveles)

Los roles se resuelven en orden de prioridad (el primero que aplica gana):

| Prioridad | Nivel | Tabla |
|---|---|---|
| 1 | Directa al usuario | `enso_roles_assignations` |
| 2 | Via grupo Enso | `enso_roles_group_assignations` |
| 3 | Via grupo AD | `enso_roles_ad_group_assignations` |

---

## Modelo de datos clave

### Dos sistemas de usuarios

```
users (Monlau/Alexia ERP)
  └── enso_users [source='ad', external_user_id → users.id]   ← staff/alumnos de Monlau en ensō

enso_users [source='local']   ← usuarios externos (psicólogas externas, etc.)
```

### Dos tipos de grupos

```
ad_groups               ← grupos de Azure AD (solo lectura, sincronización automática)

enso_groups             ← grupos manuales creados en ensō
  ├── enso_users_groups → enso_users    (miembros directos)
  └── enso_groups_ad    → ad_groups     (grupos de AD incluidos)
```

### Juegos y colecciones

```
enso_games                         ← catálogo de 22 juegos cognitivos (slug + path)
enso_collections                   ← colecciones de juegos (creadas por SOP/Teacher)
  └── enso_collections_games       ← juego + parámetros (min/max errores, tiempo, risk_rules)
enso_collections_groups           ← colección asignada a un grupo enso
enso_games_sessions               ← resultado de partida (student_id, collection_game_id, num_errors, duration)
```

---

## Páginas front-end (37 páginas Inertia)

| Módulo | Páginas |
|---|---|
| Auth | `Login`, `Activation/SetPassword`, `Activation/Error` |
| Admin | `Dashboard`, `Directory/Users`, `Directory/UsersCreate`, `Directory/Groups`, `Directory/GroupsCreate`, `Directory/Roles`, `Directory/StudentReport`, `Directory/TrackingCreate`, `Files`, `Settings`, `Library/Exercises`, `Library/Collections`, `Library/CollectionForm` |
| SOP | `Dashboard`, `Calendar`, `Cases/Students`, `Cases/Groups`, `Cases/GroupsCreate`, `Cases/StudentReport`, `Cases/TrackingCreate`, `Chat`, `Library/Exercises`, `Library/Collections`, `Library/CollectionForm` |
| Teacher | `Dashboard`, `MyClass/MyStudents`, `MyClass/MyClasses`, `MyClass/StudentReport`, `Library/Exercises`, `Library/Collections`, `Library/CollectionForm` |
| Alumno | `Dashboard` (reproductor de juegos inline), `MySpace` (chat y solicitud de apoyo) |
| Familiar | `Dashboard` (aprobaciones de chat y citas) |

Los SlideOvers (`StudentsSlideOver`, `GroupsSlideOver`, `UsersSlideOver`, `RoleSlideOver`, `AppointmentsSlideOver`) cargan datos vía `/api/{entity}/{id}` al abrirse.

---

## Módulos funcionales

### Juegos cognitivos (22 juegos en 6 dominios)

| Dominio | Juegos implementados |
|---|---|
| Atención | Go/No-Go, Stop Signal, Atención Sostenida, Atención Visual, Atención Auditiva |
| Memoria | Visual Memory, Reverse Sequence |
| Planificación | Torre de Hanoi, Trail Making, Secuencias Lógicas, Regla Oculta |
| Lenguaje | Known Words, Decisión Léxica, Words Box, Conciencia Fonológica |
| Visuoespacial | Ubongo, Figuras Superpuestas, Búsqueda Visual, Discriminación Cromática |
| Musical | Secuencia Melódica, Memoria Rítmica |
| Voz | VoiceFlow (reconocimiento de voz multilingüe ES/CA/EN) |

Los juegos son componentes React nativos. Al terminar, llaman `onGameComplete({ numErrors, duration })`. Si el slug no está registrado en `registry.tsx`, se carga el juego en modo `<iframe>`. → Ver [GAME_PLAY_FLOW.md](docs/technical/GAME_PLAY_FLOW.md)

### Informe de alumno (SOP Tracking)

SOP, Teacher y Admin acceden a la ficha completa del alumno con:
- Datos básicos (nombre, grupo, nivel de riesgo, estado de ánimo)
- Historial de sesiones de juego (con toggle de validez)
- Seguimientos cualitativos (`enso_sop_tracking`) con adjuntos PDF y control de privacidad
- Insights generados por ensō·Insight (IA)

Rutas: `/sop/students/{id}/report`, `/teacher/students/{id}/report`, `/admin/users/{id}/report`.

### Chat SOP–Alumno (multidireccional)

Flujo de aprobación: alumno solicita → familiar legal aprueba → SOP y alumno chatean en tiempo real. Estados: `pending_family → approved → closed`. Todo vía WebSockets (Laravel Reverb). → Ver [FAMILY_FLOW.md](docs/internal/FAMILY_FLOW.md)
Cualquier parte puede iniciar el flujo. Estados: `pending_tutor → approved → closed`.
- **Alumno solicita** → tutor legal aprueba → SOP y alumno chatean
- **SOP inicia** → directo (sin paso de tutor)
- **Tutor solicita** → pasa a `pending_sop` → SOP confirma

Todo vía WebSockets (Laravel Reverb). → Ver [FLOWS.md](docs/functional/FLOWS.md)

SOP crea citas con asistentes. Si el alumno tiene familiar legal → `status = pending_family` (requiere aprobación). Si no tiene familiar → `status = approved` directo. Notificaciones en tiempo real para aprobaciones y rechazos. → Ver [FAMILY_FLOW.md](docs/internal/FAMILY_FLOW.md)
### Citas (Calendario SOP — multidireccional)

Cuatro orígenes posibles con lógica automática de edad/tutor:
- **SOP crea**: directo o `pending_tutor` si alumno menor con tutor
- **Alumno adulto solicita**: `pending_sop` → SOP acepta/rechaza desde notificación
- **Alumno menor solicita**: `pending_tutor` → tutor aprueba primero
- **Tutor solicita**: `pending_sop` → SOP acepta/rechaza desde notificación

→ Ver [FLOWS.md](docs/functional/FLOWS.md)

### Derivaciones (Teacher → SOP)

Los tutores docentes pueden derivar alumnos al equipo de orientación indicando tipo (chat/cita/general), urgencia y motivo. El SOP gestiona desde su dashboard o desde `/sop/cases/referrals`.

### Invitación y activación de usuarios locales

Los usuarios `source = 'local'` se crean desde `/admin/users/create`. El sistema genera un token (TTL 48h) y lo envía via **n8n** al email. → Ver [N8N.md](docs/technical/N8N.md)

### Notificaciones en tiempo real (6 canales, 8 eventos)

Sistema completo de notificaciones WebSocket con feedback visual via toast (Sonner):
- SOP recibe solicitudes de cita con botones Aceptar/Rechazar inline
- Admin recibe nuevas solicitudes de administración
- Teacher recibe notificación cuando se le asigna una colección
- SOP/Teacher reciben confirmación cuando admin gestiona su solicitud

→ Ver [EVENTS.md](docs/technical/EVENTS.md)

### IA integrada

- **ensō·Insight**: analiza tendencias en resultados de juegos (job asíncrono). Detecta caída de atención, impulsividad, inestabilidad. Actualiza nivel de riesgo (`low / medium / high`).
- **ensō·Report**: genera resúmenes textuales para informes pedagógicos exportables a PDF.

---

## Documentación

### Técnica

| Documento | Contenido |
|---|---|
| [docs/technical/ARCHITECTURE.md](docs/technical/ARCHITECTURE.md) | Arquitectura completa: stack, Inertia, WebSockets, RBAC, auth, juegos, flujos |
| [docs/technical/DATABASE.md](docs/technical/DATABASE.md) | Schema completo de PostgreSQL: todas las tablas, relaciones y restricciones |
| [docs/technical/ROUTING.md](docs/technical/ROUTING.md) | Todos los endpoints: Inertia + API JSON con controladores y middleware |
| [docs/technical/EVENTS.md](docs/technical/EVENTS.md) | Sistema de eventos WebSocket: 6 canales, 8 eventos, payloads |
| [docs/technical/ROLES_PERMISSIONS.md](docs/technical/ROLES_PERMISSIONS.md) | RBAC: roles, slugs, middleware, diferencias entre roles |
| [docs/technical/GAME_PLAY_FLOW.md](docs/technical/GAME_PLAY_FLOW.md) | Flujo técnico del reproductor de juegos (Play.tsx + registry) |
| [docs/technical/N8N.md](docs/technical/N8N.md) | Configuración de n8n y flujo de invitación de usuarios |

### Funcional

| Documento | Contenido |
|---|---|
| [docs/internal/ROUTING.md](docs/internal/ROUTING.md) | Todos los controladores: queries, validaciones y shapes de respuesta |
| [docs/internal/Context.md](docs/internal/Context.md) | Contexto funcional completo: módulos, modelo de datos, integraciones |
| [docs/internal/GAME_PLAY_FLOW.md](docs/internal/GAME_PLAY_FLOW.md) | Detalle técnico del reproductor de juegos (Play.tsx + registry) |
| [docs/internal/FAMILY_FLOW.md](docs/internal/FAMILY_FLOW.md) | Flujo completo del familiar: chat, citas, WebSocket, restricciones |
| [docs/internal/DB_GAPS.md](docs/internal/DB_GAPS.md) | Gaps de BD identificados durante el desarrollo (documento histórico) |
| [docs/internal/FRONTEND_GAPS.md](docs/internal/FRONTEND_GAPS.md) | Estado de implementación del front-end (documento histórico) |
| [docs/internal/n8n_guide.md](docs/internal/n8n_guide.md) | Configuración de n8n y flujo de invitación de usuarios |
| [docs/functional/FLOWS.md](docs/functional/FLOWS.md) | Todos los flujos de usuario: autenticación, chat, citas, colecciones, derivaciones, admin |
| [docs/functional/SOP_GUIDE.md](docs/functional/SOP_GUIDE.md) | Guía de uso para el equipo de orientación (sin requisitos técnicos) |
| [docs/functional/TUTOR_FLOW.md](docs/functional/TUTOR_FLOW.md) | Flujo del tutor legal: chat, citas, aprobaciones, WebSocket |
| [docs/functional/CONTEXT.md](docs/functional/CONTEXT.md) | Contexto funcional y técnico del sistema |

### Académica / Proyecto

| Documento | Contenido |
|---|---|
| [docs/MEMORY.md](docs/MEMORY.md) | Guía de la memoria técnica: esquema, fuentes por sección, diagramas |
| [docs/Organization.md](docs/Organization.md) | Metodología de organización: Linear, Notion, SDD con Claude |

### Histórico

Los documentos de análisis preliminar y estado de implementación se han archivado en `docs/historic/` (DB_GAPS, FRONTEND_GAPS, análisis inicial, init.sql). Los materiales de presentación están en `docs/presentation/`.

---

## Variables de entorno relevantes

```env
APP_URL=http://localhost:8000

DB_CONNECTION=pgsql
DB_HOST=localhost
DB_PORT=5433
DB_DATABASE=enso
DB_USERNAME=postgres
DB_PASSWORD=postgres

# Microsoft OAuth (usuarios Monlau)
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
AZURE_TENANT_ID=
AZURE_REDIRECT_URI="${APP_URL}/auth/microsoft/callback"

# Queue (jobs de IA: ensō·Insight, ensō·Report)
QUEUE_CONNECTION=database

# WebSockets (Laravel Reverb — notificaciones en tiempo real)
BROADCAST_CONNECTION=reverb
REVERB_APP_ID=
REVERB_APP_KEY=
REVERB_APP_SECRET=
REVERB_HOST=localhost
REVERB_PORT=8080
REVERB_SCHEME=http

# n8n (automatización — envío de emails de activación e invitación)
N8N_ACTIVATION_WEBHOOK=http://n8n:5678/webhook/send-activation-email
```

---

## Convenciones de desarrollo

### Back-end

- Los controladores de páginas devuelven `Inertia::render('Role/Page', $props)`.
- Los controladores de API devuelven `response()->json([...])`.
- Middleware de rol: `middleware('role:admin')`, combinado con `middleware('slug:X')`.
- Paginación: siempre shape `{ currentPage, totalItems, pageSize }`.
- Props tipados en TypeScript en el mismo archivo de la página.
- Lógica compartida entre controladores de roles → `Controllers/Concerns/` (p.ej. `LoadsStudentReport`).

### Front-end

- Alias `@/` apunta a `resources/js/`.
- No se usa `import React` (JSX transform automático de React 17+).
- Llamadas Inertia: `router.get/post/put/delete(url, data)` — pasar siempre objetos literales.
- Tailwind CSS v4 — sin fichero de configuración, usando `@tailwindcss/vite`.
- Variables semánticas: `bg-bg-card`, `text-text-main`, `bg-brand-surface`.
- Páginas de biblioteca compartidas via **componentes template** en `Components/templates/`; cada rol tiene su wrapper fino.

### Añadir un nuevo juego

1. Crear el componente en `resources/js/Components/games/{categoria}/NomJoc.tsx`
2. El componente debe aceptar `GameComponentProps` y llamar a `onGameComplete(result)`
3. Registrarlo en `registry.tsx`: `'slug-del-juego': NomJoc`
4. Añadir el registro en `enso_games` con el mismo `slug`
