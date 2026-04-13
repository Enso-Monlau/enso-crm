# ROUTING_MAP.md — ensō CRM

Referencia completa del mapeo URL → Componente Inertia.

---

## Cómo funciona con Shared

`app.tsx` resuelve componentes con:

```typescript
resolve: (name) => resolvePageComponent(`./Pages/${name}.tsx`, import.meta.glob('./Pages/**/*.tsx'))
```

Esto significa que el **controller Laravel** decide qué componente renderizar, no la URL.
Para páginas compartidas, el controller simplemente apunta al mismo componente:

```php
// En AdminExercisesController:
return Inertia::render('Shared/Exercises', [...props]);

// En SopExercisesController:
return Inertia::render('Shared/Exercises', [...props]);

// En TeacherExercisesController:
return Inertia::render('Shared/Exercises', [...props]);
```

Cada controller puede pasar props diferentes (ej: filtrar ejercicios por rol),
pero el componente React es el mismo `Pages/Shared/Exercises.tsx`.

**No hace falta crear páginas dedicadas por rol.** Solo necesitas que `Shared/Exercises.tsx`
y `Shared/Collections.tsx` acepten los props necesarios (ver BACKEND_PROPS.md).

---

## Mapa completo

### Auth

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /login` | GET | `AuthController@show` | `Auth/Login` |
| `POST /login` | POST | `AuthController@store` | — (redirect) |
| `POST /logout` | POST | `AuthController@destroy` | — (redirect) |

### Admin (middleware: `auth`, `role:admin`)

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /admin/dashboard` | GET | `Admin\DashboardController@index` | `Admin/Dashboard` |
| `GET /admin/users` | GET | `Admin\UsersController@index` | `Admin/Directory/Users` |
| `GET /admin/users/create` | GET | `Admin\UsersController@create` | `Admin/Directory/UsersCreate` |
| `POST /admin/users` | POST | `Admin\UsersController@store` | — (redirect) |
| `PUT /admin/users/{id}` | PUT | `Admin\UsersController@update` | — (redirect) |
| `DELETE /admin/users/{id}` | DELETE | `Admin\UsersController@destroy` | — (redirect) |
| `GET /admin/groups` | GET | `Admin\GroupsController@index` | `Admin/Directory/Groups` |
| `PUT /admin/groups/{id}` | PUT | `Admin\GroupsController@update` | — (redirect) |
| `GET /admin/roles` | GET | `Admin\RolesController@index` | `Admin/Directory/Roles` |
| `PUT /admin/roles/{id}` | PUT | `Admin\RolesController@update` | — (redirect) |
| `DELETE /admin/roles/{id}` | DELETE | `Admin\RolesController@destroy` | — (redirect) |
| `GET /admin/exercises` | GET | `Admin\ExercisesController@index` | `Shared/Exercises` |
| `GET /admin/collections` | GET | `Admin\CollectionsController@index` | `Shared/Collections` |
| `GET /admin/files` | GET | `Admin\FilesController@index` | `Admin/Files` |
| `GET /settings` | GET | `Admin\SettingsController@index` | `Admin/Settings` |

### SOP (middleware: `auth`, `role:sop`)

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /sop/dashboard` | GET | `Sop\DashboardController@index` | `Sop/Dashboard` |
| `GET /sop/calendar` | GET | `Sop\CalendarController@index` | `Sop/Calendar` |
| `GET /sop/students` | GET | `Sop\StudentsController@index` | `Sop/Cases/Students` |
| `GET /sop/groups` | GET | `Sop\GroupsController@index` | `Sop/Cases/Groups` |
| `GET /sop/exercises` | GET | `Sop\ExercisesController@index` | `Shared/Exercises` |
| `GET /sop/collections` | GET | `Sop\CollectionsController@index` | `Shared/Collections` |
| `GET /sop/chat` | GET | `Sop\ChatController@index` | `Sop/Chat` |
| `GET /sop/chat/{id}` | GET | `Sop\ChatController@show` | `Sop/Chat` |

### Teacher (middleware: `auth`, `role:teacher`)

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /teacher/dashboard` | GET | `Teacher\DashboardController@index` | `Teacher/Dashboard` |
| `GET /teacher/students` | GET | `Teacher\StudentsController@index` | `Teacher/MyClass/MyStudents` |
| `GET /teacher/classes` | GET | `Teacher\ClassesController@index` | `Teacher/MyClass/MyClasses` |
| `GET /teacher/exercises` | GET | `Teacher\ExercisesController@index` | `Shared/Exercises` |
| `GET /teacher/collections` | GET | `Teacher\CollectionsController@index` | `Shared/Collections` |

### Student (middleware: `auth`, `role:student`)

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /student/dashboard` | GET | `Student\DashboardController@index` | `Alumn/Dashboard` |
| `GET /student/space` | GET | `Student\SpaceController@index` | `Alumn/MySpace` |
| `POST /student/mood` | POST | `Student\MoodController@store` | — (redirect) |
| `POST /student/chat/request` | POST | `Student\ChatController@request` | — (redirect) |

### Tutor Legal (middleware: `auth`, `role:tutor_legal`)

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /family/dashboard` | GET | `Family\DashboardController@index` | `Tutor/Dashboard` |
| `POST /family/chat-requests/{id}/approve` | POST | `Family\ChatController@approve` | — |
| `POST /family/chat-requests/{id}/reject` | POST | `Family\ChatController@reject` | — |

### Shared (middleware: `auth` — multi-role)

| URL | Método | Controller | Inertia::render |
|---|---|---|---|
| `GET /inbox` | GET | `Shared\InboxController@index` | `Shared/Inbox` |

### API (middleware: `auth` — fetch desde front-end)

| URL | Método | Controller | Retorna JSON |
|---|---|---|---|
| `GET /api/users/search` | GET | `Api\SearchController@users` | `AsyncOption[]` |
| `GET /api/groups/search` | GET | `Api\SearchController@groups` | `AsyncOption[]` |
| `GET /api/slugs/search` | GET | `Api\SearchController@slugs` | `AsyncOption[]` |
| `GET /api/users/{id}` | GET | `Api\UsersController@show` | `UserSlideOverData` |
| `GET /api/groups/{id}` | GET | `Api\GroupsController@show` | `GroupSlideOverData` |
| `GET /api/roles/{id}` | GET | `Api\RolesController@show` | `RoleSlideOverData` |
| `GET /api/students/{id}` | GET | `Api\StudentsController@show` | `StudentSlideOverData + related` |
| `POST /api/students/{id}/tracking` | POST | `Api\TrackingController@store` | `TrackingEntry` |
| `POST /api/appointments` | POST | `Api\AppointmentsController@store` | `AppointmentSlideOverData` |
| `PUT /api/appointments/{id}` | PUT | `Api\AppointmentsController@update` | `AppointmentSlideOverData` |
| `DELETE /api/appointments/{id}` | DELETE | `Api\AppointmentsController@destroy` | — |

---

## Sidebar — Paths actualizados

Después del rename `tutor` → `teacher` para el docente:

```typescript
case "teacher":  // antes era "tutor"
    return [
        { name: "Dashboard", path: "/teacher/dashboard", icon: Home },
        { name: "Mi Aula", icon: GraduationCap, subItems: [
            { name: "Mis Alumnos", path: "/teacher/students" },
            { name: "Mis Clases", path: "/teacher/classes" },
        ]},
        { name: "Actividades", icon: Book, subItems: [
            { name: "Ejercicios", path: "/teacher/exercises" },
            { name: "Colecciones", path: "/teacher/collections" },
        ]},
        { name: "Inbox", path: "/inbox", icon: Inbox },
    ];
```

Y `types/index.d.ts`:

```typescript
export type Role = 'admin' | 'sop' | 'teacher' | 'student' | 'tutor_legal';
```