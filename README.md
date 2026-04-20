# ensō CRM

<<<<<<< HEAD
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

=======
CRM interno para el **equipo de orientación (SOP) y psicólogas** del centro educativo Monlau. Centraliza el acompañamiento del alumnado a nivel cognitivo, emocional y educativo: juegos cognitivos, seguimientos, comunicación, citas y generación de indicadores de riesgo.

> ensō **no diagnostica**. Genera indicadores que ayudan al equipo profesional a tomar decisiones.

---

## Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Back-end | Laravel (PHP) | 12.x / PHP 8.2+ |
| Front-end | React + TypeScript | 19.x |
| SPA bridge | Inertia.js | 2.x |
| Base de datos | PostgreSQL | 16 |
| Estilos | Tailwind CSS | v4 |
| Build | Vite | 7.x |
| Infraestructura | Docker (PHP-FPM + Nginx + PostgreSQL) | — |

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
```

### Puertos

| Servicio | Puerto local |
|---|---|
| Aplicación web (Nginx) | `8000` |
| PostgreSQL | `5433` |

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

Los **juegos cognitivos** son aplicaciones independientes (Phaser, Three.js, Tone.js, Web Speech API) embebidas en el CRM vía `<iframe>`. Al terminar, el juego envía los resultados mediante `window.postMessage`:

```js
// El juego envía:
{ type: 'enso:game:result', numErrors: number, duration: number }

// El CRM recoge el mensaje y hace POST /student/game/{id}/result
```

---

## Estructura del proyecto

```
enso-crm/
├── app/
│   ├── Http/
│   │   ├── Controllers/        ← Controladores por rol (Admin/, Sop/, Teacher/, Student/, Family/, Api/)
│   │   └── Middleware/         ← HandleInertiaRequests, CheckEnsoRole
│   └── Models/                 ← Modelos Eloquent (EnsoUser, EnsoGame, EnsoCollection…)
├── database/
│   └── sql/
│       └── 02-estructura.sql   ← Esquema completo de PostgreSQL
├── docker/                     ← Configuración PHP-FPM, Nginx, PostgreSQL
├── docs/
│   ├── Context.md              ← Contexto funcional y técnico detallado
│   ├── ROUTING.md              ← Guía completa de back-end: controladores, queries, responses
│   ├── FRONTEND_GAPS.md        ← Estado del front-end y pendientes
│   └── DB_GAPS.md              ← Gaps del esquema de BD para el equipo de back-end
├── resources/
│   └── js/
│       ├── Pages/              ← Páginas Inertia (React) organizadas por rol
│       │   ├── Admin/
│       │   ├── Alumn/
│       │   ├── Auth/
│       │   ├── Shared/
│       │   ├── Sop/
│       │   ├── Teacher/
│       │   └── Tutor/
│       ├── Components/
│       │   ├── modules/        ← SlideOvers y componentes complejos (Calendar, Chat…)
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

>>>>>>> main
El sistema tiene **5 roles fijos** (no se pueden crear más, pero sus permisos/slugs sí son configurables):

| Rol | Acceso | Dashboard |
|---|---|---|
| `admin` | Gestión completa: usuarios, grupos, roles, ficheros, settings | `/admin/dashboard` |
| `sop` | Orientación: alumnos, seguimientos, chat, calendario, colecciones | `/sop/dashboard` |
| `teacher` | Docente: ver sus clases y alumnos, ejercicios y colecciones | `/teacher/dashboard` |
<<<<<<< HEAD
| `student` | Alumno: juegos, mi espacio, mood | `/student/dashboard` |
| `tutor` | Tutor legal: aprobar chat, ver progreso del alumno | `/family/dashboard` |
=======
| `student` | Alumno: jugar, ver actividad, chat con SOP | `/student/dashboard` |
| `tutor` | Tutor legal: ver datos del alumno, aprobar/rechazar solicitudes de chat | `/family/dashboard` |
>>>>>>> main

### Autenticación

- **Usuarios locales** (`source = 'local'`): email + contraseña → `POST /login`
- **Usuarios Monlau** (`source = 'AD'`): Azure OAuth vía Laravel Socialite → `GET /auth/azure`

<<<<<<< HEAD
El callback de Azure AD ejecuta en cada login: upsert de `enso_users`, sincronización de grupos AD via Microsoft Graph API, propagación a `enso_groups`, y resolución de rol en 3 niveles. La redirección post-login es automática según el rol.

### Asignación de roles (3 niveles)

Los roles se resuelven en orden de prioridad (el primero que aplica gana):

| Prioridad | Nivel | Tabla |
|---|---|---|
| 1 | Directa al usuario | `enso_roles_assignations` |
| 2 | Via grupo Enso | `enso_roles_group_assignations` |
| 3 | Via grupo AD | `enso_roles_ad_group_assignations` |
=======
La redirección post-login se hace automáticamente según el rol del usuario.
>>>>>>> main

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
<<<<<<< HEAD
enso_collections_courses           ← colección asignada a curso académico
enso_collections_groups            ← colección asignada a grupo Enso (pendiente — DB_GAPS #4)
=======
enso_collections_courses           ← colección asignada a curso
>>>>>>> main
enso_users_games                   ← resultado de partida (student_id, game_id, num_errors, duration)
```

---

<<<<<<< HEAD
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
=======
## Páginas front-end (24 páginas Inertia)

| Módulo | Páginas |
|---|---|
| Auth | `Login` |
| Admin | `Dashboard`, `Directory/Users`, `Directory/UsersCreate`, `Directory/Groups`, `Directory/GroupsCreate`, `Directory/Roles`, `Files`, `Settings` |
| SOP | `Dashboard`, `Calendar`, `Cases/Students`, `Cases/Groups`, `Chat` |
| Teacher | `Dashboard`, `MyClass/MyStudents`, `MyClass/MyClasses` |
| Alumno | `Dashboard` (con reproductor de juegos inline), `MySpace` (chat) |
| Tutor | `Dashboard` |
| Shared | `Exercises` (catálogo), `Collections` (lista), `CollectionEdit` (editor), `Inbox` |

Los SlideOvers (`StudentsSlideOver`, `GroupsSlideOver`, `UsersSlideOver`, `RoleSlideOver`, `AppointmentsSlideOver`) son componentes que cargan datos vía `/api/{entity}/{id}` al abrirse.

---

## Módulos funcionales

### Juegos cognitivos

Dominios cubiertos: lenguaje y lectura, atención, memoria de trabajo, funciones ejecutivas, visuoespacial, musical y voz multilingüe. Los resultados alimentan el perfil cognitivo del alumno (visible solo para SOP y Teacher).

### Seguimiento SOP

Notas cualitativas vinculadas al alumno (`enso_sop_tracking`): observaciones de entrevistas, decisiones de seguimiento, relación con resultados de juegos.

### Chat SOP–Alumno

Flujo de aprobación: alumno solicita → tutor legal aprueba → SOP y alumno chatean. Estados: `none → pending_tutor → pending_sop → approved → closed`.

### Alertas e indicadores de riesgo

ensō genera indicadores automáticos (`low / medium / high`) a partir de patrones en los resultados de juegos: caída de atención, impulsividad, inestabilidad entre sesiones, diferencias entre dominios cognitivos.

### IA integrada

- **ensō·Insight**: analiza tendencias en resultados de juegos (ejecutado como job en cola).
- **ensō·Report**: genera resúmenes textuales para informes pedagógicos, exportables a PDF.

---

## Documentación interna

| Documento | Descripción |
|---|---|
| [docs/Context.md](docs/Context.md) | Contexto funcional completo: qué es ensō, arquitectura, módulos |
| [docs/ROUTING.md](docs/ROUTING.md) | Guía de back-end: todos los controladores con queries, validaciones y shapes de respuesta |
| [docs/DB_GAPS.md](docs/DB_GAPS.md) | Gaps del esquema de BD que el back-end debe resolver antes de implementar ciertas rutas |
| [docs/FRONTEND_GAPS.md](docs/FRONTEND_GAPS.md) | Estado del front-end: páginas completadas y pendientes |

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

# Azure AD (OAuth para usuarios Monlau)
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
AZURE_TENANT_ID=
AZURE_REDIRECT_URI="${APP_URL}/auth/azure/callback"

# Queue (para jobs de IA: ensō·Insight, ensō·Report)
QUEUE_CONNECTION=database
>>>>>>> main
```

---

<<<<<<< HEAD
## Documentación

| Documento | Contenido |
|---|---|
| [docs/Context.md](docs/Context.md) | Contexto funcional completo: módulos, flujos, modelo de datos |
| [docs/ROUTING.md](docs/ROUTING.md) | Todos los controladores: queries, responses, lógica de negocio |
| [docs/DB_GAPS.md](docs/DB_GAPS.md) | Gaps del esquema de BD con SQL propuesto para cada uno |
| [docs/FRONTEND_GAPS.md](docs/FRONTEND_GAPS.md) | Estado del front-end: páginas completadas y pendientes |
=======
## Convenciones de desarrollo

### Back-end

- Los controladores de páginas devuelven `Inertia::render('Role/Page', $props)`.
- Los controladores de API devuelven `response()->json([...])`.
- Middleware de rol: `middleware('role:admin')`, `middleware('role:sop,teacher')`.
- Paginación: siempre shape `{ currentPage, totalItems, pageSize }`.
- Props tipados en TypeScript en el mismo archivo de la página.

### Front-end

- Alias `@/` apunta a `resources/js/`.
- No se usa `import React` (JSX transform automático de React 17+).
- Llamadas Inertia: `router.get/post/put/delete(url, data)` — pasar siempre objetos literales, no castear a `as any`.
- Tailwind CSS v4 — sin fichero de configuración, usando `@tailwindcss/vite`.

### Estructura de props Inertia

Cada página define sus tipos en el propio archivo. Los props `auth.user` se comparten globalmente desde `HandleInertiaRequests`:

```ts
// Disponible en todas las páginas vía usePage()
auth: {
  user: { id: string; name: string; email: string; role: string; avatar_path: null } | null
}
```
>>>>>>> main
