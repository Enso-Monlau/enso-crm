# Sistema de Roles y Permisos — Enso CRM

> Fuente de verdad para el sistema de control de acceso basado en roles (RBAC).
> Los roles son fijos y se definen en `EnsoRolesSeeder`. Los permisos (slugs) se asignan en `EnsoSlugsSeeder`.

---

## Roles del sistema

| Rol       | Descripción                             | Panel de acceso          |
|-----------|-----------------------------------------|--------------------------|
| `admin`   | Administrador del sistema               | `/admin/dashboard`       |
| `sop`     | Equipo de Orientación / Psicólogas      | `/sop/dashboard`         |
| `teacher` | Docente / Tutor de clase                | `/teacher/dashboard`     |
| `student` | Alumno                                  | `/student/dashboard`     |
| `tutor`   | Tutor legal (padre/madre/guardián)      | `/family/dashboard`      |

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
| `users.assign-tutor`  | Asignar tutor legal a un alumno                  |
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

### `tutor` — Tutor legal

| Slug                  | Descripción                                          |
|-----------------------|------------------------------------------------------|
| `dashboard.tutor`     | Acceso al panel del tutor legal                      |
| `children.view`       | Ver actividad e historial del hijo                   |
| `support.approve`     | Aprobar solicitudes de apoyo psicológico del hijo    |
| `mail.access`         | Acceso al correo interno                             |

---

## Mapa de rutas por rol

### Admin (`/admin/*`)
```
GET  /admin/dashboard          slug:dashboard.admin
GET  /admin/users              slug:users.manage
GET  /admin/users/create       slug:users.manage
GET  /admin/users/{id}         slug:users.manage
POST /admin/users              slug:users.manage
PUT  /admin/users/{id}         slug:users.manage
DEL  /admin/users/{id}         slug:users.manage
GET  /admin/groups             slug:groups.manage
GET  /admin/groups/create      slug:groups.manage
POST /admin/groups             slug:groups.manage
PUT  /admin/groups/{id}        slug:groups.manage
DEL  /admin/groups/{id}        slug:groups.manage
GET  /admin/roles              slug:roles.manage   (vista informativa)
PUT  /admin/roles/{id}         slug:roles.manage
GET  /admin/files              (admin group)
GET  /admin/settings           (admin group)
```

### SOP (`/sop/*`)
```
GET  /sop/dashboard            slug:dashboard.sop
GET  /sop/calendar             slug:dashboard.sop
GET  /sop/cases/students       slug:support.manage
GET  /sop/cases/groups         slug:support.manage
GET  /sop/chat/{caseId?}       slug:chat.access
```

### Teacher (`/teacher/*`)
```
GET  /teacher/dashboard        slug:dashboard.teacher
GET  /teacher/my-class/classes slug:students.view
GET  /teacher/my-class/students slug:students.view
```

### Student (`/student/*`)
```
GET  /student/dashboard        slug:dashboard.student
GET  /student/my-space         slug:support.request
```

### Family/Tutor (`/family/*`)
```
GET  /family/dashboard         slug:dashboard.tutor
```

### Compartidas
```
GET  /exercises                slug:exercises.view         (admin, teacher, sop)
GET  /collections              slug:collections.manage     (admin, teacher, sop)
GET  /collections/{id}/edit    slug:collections.manage     (admin, teacher, sop)
GET  /inbox                    slug:mail.access            (admin, sop, teacher, tutor)
```

---

## Diferencias SOP vs Teacher

Ambos roles comparten las mismas vistas y capacidades educativas, pero difieren en:

| Capacidad                              | SOP | Teacher |
|----------------------------------------|-----|---------|
| Ver resultados de alumnos              | ✓   | ✓       |
| Crear y asignar colecciones a grupos   | ✓   | ✓       |
| Gestionar casos de apoyo psicológico   | ✓   | ✗       |
| Chat en tiempo real con alumnos        | ✓   | ✗       |
| Vista clínica del alumno               | ✓   | ✗       |
| Correo interno                         | ✓   | ✓       |

La diferencia principal es que SOP tiene el componente de salud mental (`support.manage`, `chat.access`) y Teacher no.

---

## Flujo de apoyo psicológico

```
Alumno (student)
  └─ Solicita apoyo en /student/my-space     [slug: support.request]
       │
       ▼
Tutor legal (tutor)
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
