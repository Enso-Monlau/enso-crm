# Sistema de Roles y Permisos — Enso CRM

> Fuente de verdad para el sistema de control de acceso basado en roles (RBAC).
> Los roles son fijos y se definen en `EnsoRolesSeeder`. Los permisos (slugs) se asignan en `EnsoSlugsSeeder`.

---

## Roles del sistema

| Rol       | Descripción                             | Panel de acceso          |
|-----------|-----------------------------------------|--------------------------|
| `admin`   | Administrador del sistema               | `/admin/dashboard`       |
| `sop`     | Equipo de Orientación / Psicólogas      | `/sop/dashboard`         |
| `teacher` | Docente de clase                | `/teacher/dashboard`     |
| `student` | Alumno                                  | `/student/dashboard`     |
| `family`   | Familiar legal (padre/madre/guardián)      | `/family/dashboard`      |

Los roles son **inmutables** — no se crean ni eliminan desde la UI. La tabla `Admin/Directory/Roles` es solo informativa.

---

## Cómo funciona el sistema

### Middleware de acceso

Dos middlewares colaboran para proteger cada ruta:

- **`role:X`** — el rol activo del usuario debe ser `X` (ej. `role:admin`).
- **`slug:X`** — el rol activo debe tener el slug `X` asignado (ej. `slug:users.manage`).

Ambos devuelven `403` si no se cumplen. Las rutas usan ambos para garantizar que el rol correcto tenga el permiso correcto.

### Resolución del rol activo (`activeRole()`)

El método `EnsoUser::activeRole()` resuelve el rol en tres niveles (prioridad descendente):

1. **Asignación directa** — `enso_roles_assignations` (user → role)
2. **Asignación por grupo Enso** — `enso_roles_group_assignations` (enso_group → role)
3. **Asignación por grupo AD** — `enso_roles_ad_group_assignations` (ad_group → role)
4. **Fallback** — rol `student` si no hay ninguna asignación

---

## Permisos por rol (slugs)

### `admin` — Administración

| Slug                  | Descripción                                      |
|-----------------------|--------------------------------------------------|
| `dashboard.admin`     | Acceso al panel de administración                |
| `users.manage`        | Crear, editar y eliminar usuarios                |
| `users.assign-role`   | Asignar roles a usuarios                         |
| `users.assign-family`  | Asignar familiar legal a un alumno                  |
| `groups.manage`       | Crear, editar y eliminar grupos                  |
| `groups.assign-role`  | Asignar roles a grupos                           |
| `groups.assign-staff` | Asignar docente/SOP a un grupo                   |
| `groups.view`         | Ver listado de grupos del sistema                |
| `roles.manage`        | Ver roles del sistema (vista informativa)        |
| `exercises.manage`    | Crear y editar ejercicios/juegos (contenido)     |
| `exercises.view`      | Ver catálogo de ejercicios disponibles           |
| `collections.manage`  | Crear colecciones, tags y asignarlas a grupos    |
| `mail.access`         | Acceso al correo interno                         |

### `sop` — Orientación / Psicología

| Slug                  | Descripción                                          |
|-----------------------|------------------------------------------------------|
| `dashboard.sop`       | Acceso al panel SOP                                  |
| `students.view`       | Navegar por los propios alumnos                      |
| `groups.view`         | Ver listado de grupos                                |
| `results.view`        | Ver resultados y actividad de alumnos                |
| `exercises.view`      | Ver catálogo de ejercicios disponibles               |
| `collections.manage`  | Crear colecciones, tags y asignarlas a grupos        |
| `support.manage`      | Gestionar casos de apoyo psicológico                 |
| `chat.access`         | Chat en tiempo real con alumnos (caso aprobado)      |
| `mail.access`         | Acceso al correo interno                             |

### `teacher` — Docente

| Slug                  | Descripción                                      |
|-----------------------|--------------------------------------------------|
| `dashboard.teacher`   | Acceso al panel docente                          |
| `students.view`       | Navegar por los propios alumnos                  |
| `groups.view`         | Ver listado de grupos                            |
| `results.view`        | Ver resultados y actividad de alumnos            |
| `exercises.view`      | Ver catálogo de ejercicios disponibles           |
| `collections.manage`  | Crear colecciones, tags y asignarlas a grupos    |
| `mail.access`         | Acceso al correo interno                         |

> **SOP y Teacher ven lo mismo** con la diferencia de que SOP tiene acceso a casos de apoyo psicológico (`support.manage`, `chat.access`) y Teacher no.

### `student` — Alumno

| Slug                  | Descripción                                      |
|-----------------------|--------------------------------------------------|
| `dashboard.student`   | Acceso al panel de juego del alumno              |
| `exercises.play`      | Jugar ejercicios gamificados                     |
| `mood.set`            | Registrar estado de ánimo diario                 |
| `support.request`     | Solicitar apoyo psicológico (Mi Espacio)         |
| `chat.access`         | Chat en tiempo real con psicóloga (si aprobado) |

### `family` — Familiar legal

| Slug                  | Descripción                                          |
|-----------------------|------------------------------------------------------|
| `dashboard.family`     | Acceso al panel del familiar legal                      |
| `children.view`       | Ver actividad e historial del hijo                   |
| `support.approve`     | Aprobar solicitudes de apoyo psicológico del hijo    |
| `mail.access`         | Acceso al correo interno                             |

---

## Mapa de rutas por rol

### Admin (`/admin/*`)
```
GET    /admin/dashboard                            slug:dashboard.admin
GET    /admin/users                                slug:users.manage
GET    /admin/users/create                         slug:users.manage
GET    /admin/users/{id}                           slug:users.manage
POST   /admin/users                                slug:users.manage
PUT    /admin/users/{id}                           slug:users.manage
DELETE /admin/users/{id}                           slug:users.manage
GET    /admin/users/{id}/report                    slug:users.manage  ← ficha alumno
GET    /admin/users/{id}/report/trackings/create   slug:users.manage
POST   /admin/users/{id}/report/trackings          slug:users.manage
PUT    /admin/users/{id}/report/trackings/{tid}    slug:users.manage
DELETE /admin/users/{id}/report/trackings/{tid}    slug:users.manage
GET    /admin/groups                               slug:groups.manage
GET    /admin/groups/create                        slug:groups.manage
POST   /admin/groups                               slug:groups.manage
PUT    /admin/groups/{id}                          slug:groups.manage
DELETE /admin/groups/{id}                          slug:groups.manage
GET    /admin/roles                                slug:roles.manage  (informativa)
PUT    /admin/roles/{id}                           slug:roles.manage
POST   /admin/slugs                                slug:roles.manage
DELETE /admin/slugs/{id}                           slug:roles.manage
GET    /admin/exercises                            slug:exercises.manage
PUT    /admin/exercises/{id}                       slug:exercises.manage
GET    /admin/collections                          slug:collections.manage
GET    /admin/collections/create                   slug:collections.manage
POST   /admin/collections                          slug:collections.manage
GET    /admin/collections/{id}/edit               slug:collections.manage
PUT    /admin/collections/{id}                    slug:collections.manage
DELETE /admin/collections/{id}                    slug:collections.manage
GET    /admin/files                                (admin group)
GET    /admin/settings                             (admin group)
```

### SOP (`/sop/*`)
```
GET    /sop/dashboard                              slug:dashboard.sop
GET    /sop/calendar                               slug:dashboard.sop
GET    /sop/cases/students                         slug:support.manage
GET    /sop/cases/groups                           slug:support.manage
GET    /sop/cases/groups/create                    slug:support.manage
POST   /sop/cases/groups                           slug:support.manage
PUT    /sop/cases/groups/{id}                      slug:support.manage
DELETE /sop/cases/groups/{id}                      slug:support.manage
GET    /sop/students/{id}/report                   slug:support.manage ← ficha alumno
GET    /sop/students/{id}/report/trackings/create  slug:support.manage
POST   /sop/students/{id}/report/trackings         slug:support.manage
PUT    /sop/students/{id}/report/trackings/{tid}   slug:support.manage
DELETE /sop/students/{id}/report/trackings/{tid}   slug:support.manage
GET    /sop/chat/{caseId?}                         slug:chat.access
POST   /sop/chat/{caseId}/messages                 slug:chat.access
POST   /sop/chat/{caseId}/close                    slug:chat.access
GET    /sop/exercises                              slug:exercises.manage
PUT    /sop/exercises/{id}                         slug:exercises.manage
GET    /sop/collections                            slug:collections.manage
GET    /sop/collections/create                     slug:collections.manage
POST   /sop/collections                            slug:collections.manage
GET    /sop/collections/{id}/edit                  slug:collections.manage
PUT    /sop/collections/{id}                       slug:collections.manage
DELETE /sop/collections/{id}                       slug:collections.manage
```

### Teacher (`/teacher/*`)
```
GET  /teacher/dashboard                            slug:dashboard.teacher
GET  /teacher/classes                              slug:students.view
GET  /teacher/students                             slug:students.view
GET  /teacher/students/{id}/report                 slug:students.view  ← ficha reducida
GET  /teacher/exercises                            slug:exercises.view
GET  /teacher/collections                          slug:collections.manage
GET  /teacher/collections/{id}/edit               slug:collections.manage
PUT  /teacher/collections/{id}                    slug:collections.manage
```

### Student (`/student/*`)
```
GET   /student/dashboard                           slug:dashboard.student
POST  /student/mood                                slug:mood.set
POST  /student/game/{collectionGameId}/result      slug:exercises.play
GET   /student/my-space                            slug:support.request
POST  /student/support-request                     slug:support.request
POST  /student/support-request/{id}/messages       slug:support.request
POST  /student/support-request/{id}/close          slug:support.request
```

### Family/Familiar (`/family/*`)
```
GET   /family/dashboard                            slug:dashboard.family
POST  /family/chat-requests/{id}/approve           slug:support.approve
POST  /family/chat-requests/{id}/reject            slug:support.approve
POST  /family/sessions/{id}/approve                slug:support.approve
POST  /family/sessions/{id}/reject                 slug:support.approve
```

### API JSON (`/api/*`) — middleware: auth
```
GET    /api/users/search
GET    /api/groups/search
GET    /api/ad-groups/search
GET    /api/slugs/search
GET    /api/collections/search
GET    /api/users/{id}
GET    /api/groups/{id}
GET    /api/groups/{id}/collections
PUT    /api/groups/{id}/collections
GET    /api/roles/{id}
GET    /api/students/{id}
POST   /api/students/{id}/tracking
GET    /api/students/{id}/collections
PUT    /api/students/{id}/collections
POST   /api/games/{collectionGameId}/result
PATCH  /api/game-sessions/{sessionId}/is-valid
POST   /api/appointments
PUT    /api/appointments/{id}
DELETE /api/appointments/{id}
POST   /api/admin-requests            (cualquier usuario autenticado)
PATCH  /api/admin-requests/{id}/status (solo admin)
```

### Rutas de autenticación
```
GET  /login                  (guest)
POST /login                  (guest)
GET  /auth/microsoft         (guest)
GET  /auth/microsoft/callback (guest)
POST /logout                 (auth)
GET  /activate/{token}       (guest)
POST /activate/{token}       (guest)
GET  /files/tracking/{fileId} (auth — descarga de adjuntos de seguimiento)
```

---

## Diferencias SOP vs Teacher

Ambos roles comparten las mismas vistas y capacidades educativas, pero difieren en:

| Capacidad                                    | SOP | Teacher |
|----------------------------------------------|-----|---------|
| Ver resultados de alumnos                    | ✓   | ✓       |
| Ver ficha del alumno (StudentReport)         | ✓   | ✓       |
| Editar seguimientos (SOP Tracking)           | ✓   | ✗       |
| Gestionar grupos propios                     | ✓   | ✗       |
| Crear y editar colecciones                   | ✓   | ✓ (edit)|
| Gestionar casos de apoyo psicológico         | ✓   | ✗       |
| Chat en tiempo real con alumnos              | ✓   | ✗       |
| Acceso a datos clínicos/riesgo del alumno    | ✓   | ✗       |
| Correo interno                               | ✓   | ✓       |

- **SOP** ve la ficha del alumno con edición completa de seguimientos y datos de riesgo.
- **Teacher** ve la ficha en modo solo lectura, sin datos clínicos sensibles.
- **Teacher** puede editar colecciones asignadas a sus clases pero no crear nuevas.

---

## Flujo de apoyo psicológico

```
Alumno (student)
  └─ Solicita apoyo en /student/my-space     [slug: support.request]
       │
       ▼
Familiar legal (familiar)
  └─ Aprueba la solicitud en /family/dashboard  [slug: support.approve]
       │
       ▼
SOP (sop)
  └─ Gestiona el caso en /sop/cases/students    [slug: support.manage]
  └─ Inicia chat en tiempo real en /sop/chat/{caseId}  [slug: chat.access]
       │
       ▼
Alumno (student)
  └─ Accede al chat en /student/my-space         [slug: chat.access]
```

---

## Archivos clave

| Archivo | Propósito |
|---------|-----------|
| `database/seeders/EnsoRolesSeeder.php` | Define los 5 roles fijos del sistema |
| `database/seeders/EnsoSlugsSeeder.php` | Define todos los slugs y sus asignaciones a roles |
| `app/Http/Middleware/CheckEnsoRole.php` | Middleware `role:X` |
| `app/Http/Middleware/CheckEnsoSlug.php` | Middleware `slug:X` |
| `app/Models/EnsoUser.php` | `activeRole()` — resolución de rol en 3 niveles |
| `routes/web.php` | Definición completa de rutas con middleware |
