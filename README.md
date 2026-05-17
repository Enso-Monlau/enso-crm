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
│   │   ├── Controllers/        ← Controladores por rol (Admin/, Sop/, Teacher/, Student/, Tutor/, Api/)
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
│       │   ├── Games/          ← Página de prueba local (solo dev)
│       │   ├── Sop/
│       │   ├── Student/
│       │   ├── Teacher/
│       │   └── Tutor/
│       ├── Components/
│       │   ├── games/          ← 22 juegos en 6 dominios + registry.tsx
│       │   ├── modules/        ← Bloques funcionales (Play, Calendar, Chat…)
│       │   ├── shared/         ← Componentes reutilizables entre roles
│       │   └── ui/             ← Primitivos de UI (Button, Card, Badge, Input…)
│       └── Layouts/            ← MainLayout (staff) + GamifiedLayout (alumno/tutor)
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
| `tutor` | Tutor legal: ver datos del alumno, aprobar/rechazar solicitudes de chat y citas | `/family/dashboard` |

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
| Tutor | `Dashboard` (aprobaciones de chat y citas) |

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

Los juegos son componentes React nativos. Al terminar, llaman `onGameComplete({ numErrors, duration })`. Si el slug no está registrado en `registry.tsx`, se carga el juego en modo `<iframe>`. → Ver [GAME_PLAY_FLOW.md](docs/internal/GAME_PLAY_FLOW.md)

### Informe de alumno (SOP Tracking)

El SOP, Teacher y Admin pueden acceder a la ficha completa del alumno con:
- Datos básicos (nombre, DNI, grupo, nivel de riesgo, estado de ánimo)
- Historial de sesiones de juego (con validez configurable)
- Seguimientos cualitativos (`enso_sop_tracking`) con adjuntos PDF
- CRUD de notas de seguimiento con formulario dedicado

Rutas: `/sop/students/{id}/report`, `/teacher/students/{id}/report`, `/admin/users/{id}/report`.

### Chat SOP–Alumno

Flujo de aprobación: alumno solicita → tutor legal aprueba → SOP y alumno chatean en tiempo real. Estados: `pending_tutor → approved → closed`. Todo vía WebSockets (Laravel Reverb). → Ver [TUTOR_FLOW.md](docs/internal/TUTOR_FLOW.md)

### Citas (Calendario SOP)

SOP crea citas con asistentes. Si el alumno tiene tutor legal → `status = pending_tutor` (requiere aprobación). Si no tiene tutor → `status = approved` directo. Notificaciones en tiempo real para aprobaciones y rechazos. → Ver [TUTOR_FLOW.md](docs/internal/TUTOR_FLOW.md)

### Invitación y activación de usuarios locales

Los usuarios `source = 'local'` (psicólogas externas, etc.) se crean desde `/admin/users/create`. El sistema genera un token de activación (TTL 48h) y lo envía via **n8n** al email del usuario. Al hacer clic, el usuario establece su contraseña y queda activo. → Ver [n8n_guide.md](docs/internal/n8n_guide.md)

### Solicitudes al administrador (AdminRequests)

Cualquier usuario autenticado puede enviar solicitudes al admin (tipo: `suggestion`, `create_user`, `modify_role`, `other`). El admin las gestiona desde su dashboard.

### IA integrada

- **ensō·Insight**: analiza tendencias en resultados de juegos (job en cola). Detecta caída de atención, impulsividad, inestabilidad, diferencias entre dominios. Actualiza el nivel de riesgo del alumno (`low / medium / high`).
- **ensō·Report**: genera resúmenes textuales para informes pedagógicos exportables a PDF. Se encola al solicitar un informe desde el panel SOP.

---

## Documentación

### Entregable

| Documento | Contenido |
|---|---|
| [docs/MEMORY.md](docs/MEMORY.md) | Guía de la memoria técnica: esquema, fuentes por sección, diagramas |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Arquitectura completa: stack, Inertia, WebSockets, RBAC, auth, juegos, UI, infraestructura |
| [docs/ROLES.md](docs/ROLES.md) | RBAC: roles, slugs por rol, mapa de rutas, flujo de apoyo psicológico |
| [docs/Organization.md](docs/Organization.md) | Metodología de organización: Linear, Notion, SDD con Claude |

### Interna (desarrollo)

| Documento | Contenido |
|---|---|
| [docs/internal/ROUTING.md](docs/internal/ROUTING.md) | Todos los controladores: queries, validaciones y shapes de respuesta |
| [docs/internal/Context.md](docs/internal/Context.md) | Contexto funcional completo: módulos, modelo de datos, integraciones |
| [docs/internal/GAME_PLAY_FLOW.md](docs/internal/GAME_PLAY_FLOW.md) | Detalle técnico del reproductor de juegos (Play.tsx + registry) |
| [docs/internal/TUTOR_FLOW.md](docs/internal/TUTOR_FLOW.md) | Flujo completo del tutor: chat, citas, WebSocket, restricciones |
| [docs/internal/DB_GAPS.md](docs/internal/DB_GAPS.md) | Gaps de BD identificados durante el desarrollo (documento histórico) |
| [docs/internal/FRONTEND_GAPS.md](docs/internal/FRONTEND_GAPS.md) | Estado de implementación del front-end (documento histórico) |
| [docs/internal/n8n_guide.md](docs/internal/n8n_guide.md) | Configuración de n8n y flujo de invitación de usuarios |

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
