# ROUTING — Rutas y controladores de ensō CRM

Referencia técnica de todos los endpoints. Stack: Laravel 12 + Inertia.js 2.x.

---

## Cómo funciona Inertia

Las rutas Inertia devuelven componentes React con props (no JSON). El controlador hace `Inertia::render('Sop/Dashboard', [...])` y el cliente monta el componente React correspondiente sin recarga de página.

Las rutas API `/api/*` sí devuelven JSON puro (para AsyncSelect, SlideOvers, etc.).

**Props globales** (inyectadas en cada petición via `HandleInertiaRequests`):
- `auth.user` — usuario autenticado con rol activo
- `upcomingNotifications` — próximas citas del usuario
- `actionNotifications` — notificaciones de acción pendientes (server-side)
- `familyStudents`, `familySelectedStudentId` — solo para familiares legales (rol `family`)

---

## Middleware de protección

| Middleware | Función |
|---|---|
| `auth` | Usuario autenticado |
| `role:X` | Rol activo del usuario debe ser X |
| `slug:X` | El rol activo debe tener el permiso (slug) X |

---

## Auth

| Método | Ruta | Controlador | Notas |
|---|---|---|---|
| GET | `/login` | `AuthController::showLoginForm` | Vista de login |
| POST | `/login` | `AuthController::login` | Login local |
| GET | `/auth/microsoft` | `MicrosoftAuthController::redirect` | Inicia OAuth |
| GET | `/auth/microsoft/callback` | `MicrosoftAuthController::callback` | Callback OAuth + sync AD |
| POST | `/logout` | `AuthController::logout` | |
| GET | `/activate/{token}` | `ActivationController::showForm` | Formulario de contraseña |
| POST | `/activate/{token}` | `ActivationController::activate` | Activa cuenta |
| GET | `/profile` | `ProfileController::show` | Inertia: Profile |
| PUT | `/profile` | `ProfileController::update` | Actualiza perfil |
| GET | `/files/tracking/{fileId}` | closure | Descarga segura de adjuntos |

---

## Admin — prefijo `/admin`, middleware `role:admin`

### Dashboard
| GET | `/admin/dashboard` | `Admin/DashboardController::index` | Inertia: Admin/Dashboard |

### Usuarios — `slug:users.manage`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/admin/users` | `index` |
| GET | `/admin/users/create` | `create` |
| POST | `/admin/users` | `store` |
| PUT | `/admin/users/{id}` | `update` |
| DELETE | `/admin/users/{id}` | `destroy` |

### Grupos — `slug:users.manage`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/admin/groups` | `index` |
| GET | `/admin/groups/create` | `create` |
| POST | `/admin/groups` | `store` |
| PUT | `/admin/groups/{id}` | `update` |
| DELETE | `/admin/groups/{id}` | `destroy` |

### Roles y slugs — `slug:roles.manage`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/admin/roles` | `RolesController::index` |
| PUT | `/admin/roles/{id}` | `update` — actualiza nombre/descripción |
| POST | `/admin/slugs` | `storeSlag` — crea nuevo permiso |
| DELETE | `/admin/slugs/{id}` | `destroySlug` |

### Otras páginas admin
| Método | Ruta | Notas |
|---|---|---|
| GET | `/admin/requests` | `Admin/RequestsController::index` — gestión de solicitudes |
| GET | `/admin/files` | Listado de archivos del sistema |
| GET | `/admin/users/{id}/report` | `Admin/StudentReportController` |

---

## SOP — prefijo `/sop`, middleware `role:sop`

### Dashboard — `slug:dashboard.sop`
| GET | `/sop/dashboard` | `Sop/DashboardController::index` |

### Calendario
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/sop/calendar` | `CalendarController::index` — vista mensual con citas y colecciones |
| POST | `/sop/calendar/{id}/confirm` | `::confirm` — acepta cita `pending_sop` |
| POST | `/sop/calendar/{id}/reject-request` | `::rejectRequest` — rechaza cita `pending_sop` |

### Chat — `slug:chat.access`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/sop/chat/{caseId?}` | `ChatController::index` |
| POST | `/sop/chat/initiate` | `::initiate` — SOP inicia chat con alumno |
| POST | `/sop/chat/{caseId}/messages` | `::sendMessage` |
| POST | `/sop/chat/{caseId}/close` | `::close` |

### Casos — `slug:support.manage`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/sop/cases/students` | `StudentsController::index` |
| GET | `/sop/cases/referrals` | `ReferralController::index` |
| GET | `/sop/cases/groups` | `GroupsController::index` |
| GET | `/sop/cases/groups/create` | `::create` |
| POST | `/sop/cases/groups` | `::store` |
| PUT | `/sop/cases/groups/{id}` | `::update` |
| DELETE | `/sop/cases/groups/{id}` | `::destroy` |

### Informe de alumno — `slug:support.manage`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/sop/students/{id}/report` | `StudentReportController::show` |
| GET | `/sop/students/{id}/report/trackings/create` | `::createTracking` |
| POST | `/sop/students/{id}/report/trackings` | `::storeTracking` |
| PUT | `/sop/students/{id}/report/trackings/{tid}` | `::updateTracking` |
| DELETE | `/sop/students/{id}/report/trackings/{tid}` | `::destroyTracking` |
| DELETE | `/sop/students/{id}/report/trackings/{tid}/files/{fid}` | `::destroyFile` |

### Derivaciones
| Método | Ruta | Controlador |
|---|---|---|
| POST | `/sop/referrals/{id}/resolve` | `ReferralController::resolve` |
| POST | `/sop/referrals/{id}/dismiss` | `::dismiss` |

### Biblioteca — `slug:collections.manage` / `slug:exercises.manage`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/sop/exercises` | `GamesController::index` |
| PUT | `/sop/exercises/{id}` | `::update` |
| GET | `/sop/collections` | `CollectionsController::index` |
| GET | `/sop/collections/create` | `::create` |
| GET | `/sop/collections/{id}/edit` | `::edit` |
| POST | `/sop/collections` | `::store` |
| PUT | `/sop/collections/{id}` | `::update` |
| DELETE | `/sop/collections/{id}` | `::destroy` |

---

## Teacher — prefijo `/teacher`, middleware `role:teacher`

### Dashboard
| GET | `/teacher/dashboard` | `Teacher/DashboardController::index` |

### Mis clases y alumnos — `slug:students.view`
| Método | Ruta | Controlador |
|---|---|---|
| GET | `/teacher/my-class/classes` | `ClassesController::index` |
| GET | `/teacher/my-class/students` | `StudentsController::index` |
| POST | `/teacher/referrals` | `ReferralController::store` — deriva alumno al SOP |

### Informe de alumno — `slug:students.view`
| Método | Ruta |
|---|---|
| GET | `/teacher/students/{id}/report` |
| GET | `/teacher/students/{id}/report/trackings/create` |
| POST/PUT/DELETE | `/teacher/students/{id}/report/trackings/{tid}` |

### Biblioteca — `slug:collections.view` / `slug:exercises.view`
| Método | Ruta | Notas |
|---|---|---|
| GET | `/teacher/exercises` | Solo lectura |
| GET | `/teacher/collections` | Solo lectura |
| GET | `/teacher/collections/{id}/edit` | Puede ver, no editar |

---

## Student — prefijo `/student`, middleware `role:student`

| Método | Ruta | Controlador | Notas |
|---|---|---|---|
| GET | `/student/dashboard` | `DashboardController::index` | Juegos pendientes, mood, citas |
| POST | `/student/mood` | `MoodController::store` | Registro diario de estado de ánimo |
| POST | `/student/game/{collectionGameId}/result` | `GamesController::result` | Resultado de partida |
| GET | `/student/my-space` | `MySpaceController::index` | Chat de orientación |
| POST | `/student/appointment-request` | `AppointmentController::store` | Solicitar cita al SOP |
| POST | `/student/support-request` | `SupportRequestController::store` | Solicitar chat |
| POST | `/student/support-request/{id}/messages` | `::sendMessage` | Enviar mensaje |
| POST | `/student/support-request/{id}/close` | `::close` | Cerrar conversación |

---

## Family — prefijo `/family`, middleware `role:family`

| Método | Ruta | Controlador |
|---|---|---|
| GET | `/family/dashboard` | `Family\DashboardController::index` |
| POST | `/family/chat-requests` | `Family\SupportRequestController::store` — familiar inicia chat |
| POST | `/family/chat-requests/{id}/approve` | `::approve` |
| POST | `/family/chat-requests/{id}/reject` | `::reject` |
| POST | `/family/sessions` | `Family\SessionController::store` — familiar solicita cita |
| POST | `/family/sessions/{id}/approve` | `::approve` |
| POST | `/family/sessions/{id}/reject` | `::reject` |

---

## API JSON — prefijo `/api`, middleware `auth`

### Búsquedas (AsyncSelect)
| GET | `/api/users/search?q=&role=` | `SearchController::users` |
| GET | `/api/groups/search?q=` | `::groups` |
| GET | `/api/ad-groups/search?q=` | `::adGroups` |
| GET | `/api/slugs/search?q=` | `::slugs` |
| GET | `/api/collections/search?q=` | `::collections` |
| GET | `/api/students/search-for-chat?q=` | `StudentsController::searchForChat` — filtra alumnos sin chat activo |

### Entidades para SlideOvers
| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/users/{id}` | Datos completos para SlideOver |
| POST | `/api/users/{id}/resend-invitation` | Reenvía email de activación |
| GET | `/api/groups/{id}` | |
| GET | `/api/groups/{id}/collections` | Colecciones de un grupo |
| PUT | `/api/groups/{id}/collections` | Actualiza colecciones de un grupo |
| GET | `/api/roles/{id}` | |
| GET | `/api/students/{id}` | Ficha completa para SlideOver |
| GET | `/api/students/{id}/collections` | |
| PUT | `/api/students/{id}/collections` | |
| POST | `/api/students/{id}/analyze-insight` | Dispara Job de ensō·Insight |

### Citas
| Método | Ruta | Controlador |
|---|---|---|
| POST | `/api/appointments` | `Sop/CalendarController::store` |
| PUT | `/api/appointments/{id}` | `::update` |
| DELETE | `/api/appointments/{id}` | `::destroy` |

### Juegos y sesiones
| Método | Ruta | Controlador |
|---|---|---|
| POST | `/api/games/{collectionGameId}/result` | `GameSessionsController::result` |
| PATCH | `/api/game-sessions/{sessionId}/is-valid` | `::toggleValidity` |

### Solicitudes al admin
| Método | Ruta | Middleware | Controlador |
|---|---|---|---|
| POST | `/api/admin-requests` | `auth` | `AdminRequestsController::store` |
| PATCH | `/api/admin-requests/{id}/status` | `auth + role:admin` | `::updateStatus` |

---

## Convenciones de desarrollo

- **Inertia renders**: `Inertia::render('Rol/Pagina', [...])` — el string debe coincidir con la ruta del componente en `resources/js/Pages/`
- **Paginación**: `->paginate(20)` devuelto como `PaginatedCollection` con `currentPage`, `totalItems`, `pageSize`
- **Alias `@/`**: mapea a `resources/js/` — usar en todos los imports del front
- **router de Inertia**: usar `router.get/post/put/delete/patch` en lugar de `fetch` para navegación con Inertia
- **No importar React**: React 19 no requiere `import React` en cada archivo
