# ensō CRM

CRM interno para el equipo de orientación (SOP) y psicólogas del centro educativo Monlau. Centraliza el acompañamiento del alumnado a nivel cognitivo, emocional y educativo.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Back-end | Laravel 12 (PHP 8.4) |
| Front-end | React 19 + TypeScript + Inertia.js |
| Base de datos | PostgreSQL |
| Estilos | Tailwind CSS v4 |
| Build | Vite 7 |
| Infraestructura | Docker (PHP-FPM + Nginx + PostgreSQL) |

---

## Arranque rápido

```bash
cp .env.example .env
docker compose up -d
docker compose exec php composer install
docker compose exec php php artisan key:generate
docker compose exec php php artisan migrate --seed
npm install && npm run dev
```

La aplicación estará disponible en `http://localhost`.

---

## Arquitectura

```
Browser
  └── React (Inertia client)
        ↕ Inertia protocol (XHR + JSON)
  Laravel controller
        └── Inertia::render('Pages/Component', $props)
              └── PostgreSQL (Eloquent ORM)
```

Inertia.js une Laravel y React como una SPA sin API REST separada para las páginas. Las llamadas asíncronas (SlideOvers, búsquedas) usan endpoints JSON bajo `/api/`.

---

## Estructura de carpetas

```
app/
├── Http/
│   ├── Controllers/        ← Controladores por rol (Admin/, Sop/, Teacher/, Student/, Family/, Api/)
│   └── Middleware/         ← HandleInertiaRequests, CheckEnsoRole
└── Models/                 ← Modelos Eloquent (EnsoUser, EnsoGame, EnsoCollection…)

docs/
├── Context.md              ← Contexto funcional y técnico detallado
├── ROUTING.md              ← Guía completa de back-end: controladores, queries, responses
├── FRONTEND_GAPS.md        ← Estado del front-end y pendientes
└── DB_GAPS.md              ← Gaps del esquema de BD para el equipo de back-end

resources/js/
├── Pages/                  ← Páginas Inertia (React) organizadas por rol
│   ├── Admin/
│   ├── Alumn/
│   ├── Sop/
│   ├── Teacher/
│   ├── Tutor/
│   └── Shared/
├── Components/
│   ├── modules/            ← SlideOvers y componentes complejos (Calendar, Chat…)
│   ├── shared/             ← Componentes reutilizables entre roles
│   └── ui/                 ← Primitivos de UI (Button, Card, Badge, Input…)
└── Layouts/                ← MainLayout (staff) + GamifiedLayout (alumno/tutor)
```

---

## Roles de usuario

El sistema tiene **5 roles fijos** (no se pueden crear más, pero sus permisos/slugs sí son configurables):

| Rol | Acceso | Dashboard |
|---|---|---|
| `admin` | Gestión completa: usuarios, grupos, roles, ficheros, settings | `/admin/dashboard` |
| `sop` | Orientación: alumnos, seguimientos, chat, calendario, colecciones | `/sop/dashboard` |
| `teacher` | Docente: ver sus clases y alumnos, ejercicios y colecciones | `/teacher/dashboard` |
| `student` | Alumno: juegos, mi espacio, mood | `/student/dashboard` |
| `tutor` | Tutor legal: aprobar chat, ver progreso del alumno | `/family/dashboard` |

### Autenticación

- **Usuarios locales** (`source = 'local'`): email + contraseña → `POST /login`
- **Usuarios Monlau** (`source = 'AD'`): Azure OAuth vía Laravel Socialite → `GET /auth/azure`

El callback de Azure AD ejecuta en cada login: upsert de `enso_users`, sincronización de grupos AD via Microsoft Graph API, propagación a `enso_groups`, y resolución de rol en 3 niveles. La redirección post-login es automática según el rol.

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
  └── enso_users [source='AD', external_user_id → users.id]   ← staff/alumnos de Monlau en ensō

enso_users [source='local']   ← usuarios externos (psicólogas externas, etc.)
```

Todos los roles, juegos, seguimientos y comunicaciones operan sobre `enso_users`.

### Dos tipos de grupos

```
ad_groups               ← grupos de Azure AD (solo lectura, sincronización automática)

enso_groups             ← grupos manuales creados en ensō
  ├── enso_users_groups → enso_users    (miembros directos)
  └── enso_groups_ad    → ad_groups     (grupos de AD incluidos)
```

### Juegos y colecciones

```
enso_games                         ← catálogo de juegos (con URL externa)
enso_collections                   ← colecciones de juegos
  └── enso_collections_games       ← juego + parámetros (min/max errores, tiempo)
enso_collections_courses           ← colección asignada a curso académico
enso_collections_groups            ← colección asignada a grupo Enso (pendiente — DB_GAPS #4)
enso_users_games                   ← resultado de partida (student_id, game_id, num_errors, duration)
```

---

## Variables de entorno relevantes

```env
DB_CONNECTION=pgsql
DB_HOST=postgres
DB_PORT=5432
DB_DATABASE=enso
DB_USERNAME=enso
DB_PASSWORD=secret

AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
AZURE_TENANT_ID=
AZURE_REDIRECT_URI=http://localhost/auth/azure/callback
```

---

## Documentación

| Documento | Contenido |
|---|---|
| [docs/Context.md](docs/Context.md) | Contexto funcional completo: módulos, flujos, modelo de datos |
| [docs/ROUTING.md](docs/ROUTING.md) | Todos los controladores: queries, responses, lógica de negocio |
| [docs/DB_GAPS.md](docs/DB_GAPS.md) | Gaps del esquema de BD con SQL propuesto para cada uno |
| [docs/FRONTEND_GAPS.md](docs/FRONTEND_GAPS.md) | Estado del front-end: páginas completadas y pendientes |
