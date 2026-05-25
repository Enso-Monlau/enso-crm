# Routing & Controllers — Guía de Back-end

> **Nota**: Este documento fue redactado como guía de implementación durante el desarrollo. Las secciones 3–12 describen la lógica de los controladores tal como fue diseñada (con algunos TODO que ya han sido resueltos). Para el estado actual de rutas y controladores implementados, ver la sección §13 y `routes/web.php`.

Este documento es la referencia técnica del back-end. Detalla cada ruta, el controlador que la gestiona, la lógica, los datos a devolver y las reglas de validación.

---

## 1. Cómo funciona Inertia

`app.tsx` resuelve componentes con:
```tsx
resolve: (name) => resolvePageComponent(`./Pages/${name}.tsx`, import.meta.glob('./Pages/**/*.tsx'))
```
El controller Laravel decide qué componente React renderizar. El string que se pasa a `Inertia::render()` es la ruta del archivo dentro de `resources/js/Pages/`, sin extensión:
```php
return Inertia::render('Admin/Library/Exercises', $props);
// → resources/js/Pages/Admin/Library/Exercises.tsx
```

### Arquitectura de templates (front-end)

Las páginas que son funcionalmente iguales entre roles (Exercises, Collections, CollectionForm, Inbox) comparten lógica a través de **componentes template** en `Components/templates/`. Cada `Pages/[rol]/` contiene un wrapper fino que solo aporta el `baseUrl`:

```tsx
// Pages/Admin/Library/Exercises.tsx — solo esto
export default function Exercises(props) {
    return <ExercisesPage {...props} baseUrl="/admin" />;
}
```

Esto significa que **el back-end debe usar renders por rol** (no `Shared/`), pero puede pasar **exactamente los mismos props** en los tres roles para estas páginas.

---

## 2. Infraestructura compartida

### 2.1 HandleInertiaRequests

`app/Http/Middleware/HandleInertiaRequests.php` — share props automáticos en **todas** las páginas:

```php
public function share(Request $request): array
{
    $user = $request->user(); // EnsoUser autenticado

    return array_merge(parent::share($request), [
        'auth' => [
            'user' => $user ? [
                'id'          => (string) $user->id,
                'name'        => $user->fullName(),        // name + last_name_1
                'email'       => $user->email,
                'role'        => $user->activeRole()?->name, // 'admin'|'sop'|'teacher'|'student'|'family'
                'avatar_path' => null,                     // pendiente
            ] : null,
        ],
    ]);
}
```

**Nota:** `activeRole()` debe buscar en `enso_roles_assignations` el rol del usuario. Si tiene varios (asignación directa + herencia de grupo), devolver el de mayor privilegio o el último asignado directamente.

### 2.2 Autenticación — dos flujos

**Flujo A — Usuario local (source = 'local'):**
- Email + contraseña → `Auth::attempt()` sobre `enso_users`
- Guard: `web` con provider personalizado apuntando a `enso_users`

**Flujo B — Usuario Monlau (source = 'ad'):**
- Botón "Entrar con Microsoft" → redirect a Azure OAuth (Socialite)
- Callback: buscar `enso_users` por `email` o crear uno con `source = 'ad'`
- Si el usuario es nuevo: buscar su `users.id` por `alexia_guid_persona` y enlazar `external_user_id`

**Redirección post-login** según rol:
```php
match($user->activeRole()->name) {
    'admin'   => '/admin/dashboard',
    'sop'     => '/sop/dashboard',
    'teacher' => '/teacher/dashboard',
    'student' => '/student/dashboard',
    'family'   => '/family/dashboard',
};
```

### 2.3 Role Middleware

Crear `App\Http\Middleware\CheckEnsoRole`:
```php
// Uso en rutas: middleware('role:admin'), middleware('role:sop,teacher')
public function handle(Request $request, Closure $next, string ...$roles): Response
{
    $userRole = $request->user()?->activeRole()?->name;
    if (!in_array($userRole, $roles)) {
        abort(403);
    }
    return $next($request);
}
```

### 2.4 Helper de paginación

Todos los listados devuelven este shape:
```php
// Helper reutilizable
function paginationMeta($paginator): array {
    return [
        'currentPage' => $paginator->currentPage(),
        'totalItems'  => $paginator->total(),
        'pageSize'    => $paginator->perPage(),
    ];
}
```

### 2.5 Modelos Eloquent relevantes

| Modelo | Tabla |
|---|---|
| `EnsoUser` | `enso_users` |
| `EnsoRole` | `enso_roles` |
| `EnsoSlug` | `enso_slugs` |
| `EnsoGroup` | `enso_groups` |
| `AdGroup` | `ad_groups` |
| `EnsoGame` | `enso_games` |
| `EnsoCollection` | `enso_collections` |
| `EnsoCollectionGame` | `enso_collections_games` |
| `EnsoGameSession` | `enso_games_sessions` |
| `EnsoSopTracking` | `enso_sop_tracking` |
| `EnsoAdminRequest` | `enso_admin_requests` |
| `EnsoMessage` | `enso_messages` |
| `EnsoAppointment` | `enso_appointments` |
| `EnsoFile` | `enso_files` |
| `EnsoTag` | `enso_tags` |

---

## 3. Auth — `App\Http\Controllers\AuthController`

### `GET /login` → `show()`
```php
// Si ya está autenticado, redirigir al dashboard de su rol
if (Auth::check()) return redirect($this->roleRedirect());

return Inertia::render('Auth/Login');
// Sin props — el formulario gestiona su propio estado
```

### `POST /login` → `store()`
```php
// Validación
$data = $request->validate([
    'email'    => 'required|email',
    'password' => 'required|string',
    'remember' => 'boolean',
]);

// Intento de login
if (!Auth::attempt(['email' => $data['email'], 'password' => $data['password']], $data['remember'] ?? false)) {
    return back()->withErrors(['email' => 'Credenciales incorrectas.']);
}

$request->session()->regenerate();
return redirect($this->roleRedirect());
```

### `GET /auth/microsoft` → `MicrosoftAuthController@redirect()`
```php
return Socialite::driver('azure')->redirect();
```

### `GET /auth/microsoft/callback` → `MicrosoftAuthController@callback()`
```php
// Implementado en MicrosoftAuthController (no en AuthController)
// Flujo completo: Socialite → upsert enso_users → Graph API → sync ad_groups
//                → enso_user_ad_groups → enso_groups → activeRole() → redirect
```

### `POST /logout` → `destroy()`
```php
Auth::logout();
$request->session()->invalidate();
$request->session()->regenerateToken();
return redirect('/login');
```

---

## 4. Admin — middleware: `['auth', 'role:admin']`

### `GET /admin/dashboard` → `Admin\DashboardController@index()`

KPIs reales + panel de solicitudes recibidas de SOP y Teachers.

```php
return Inertia::render('Admin/Dashboard', [
    'stats' => [
        'students' => (int) ($usersByRole['student'] ?? 0),
        'teachers' => (int) ($usersByRole['teacher'] ?? 0),
        'sops'     => (int) ($usersByRole['sop']     ?? 0),
        'family'   => (int) ($usersByRole['family']   ?? 0),
    ],
    'openSopCases'         => EnsoSupportRequest::whereIn('status', ['pending_family', 'approved'])->count(),
    'pendingAppointments'  => EnsoAppointment::where('status', 'pending_family')->count(),
    'pendingAdminRequests' => EnsoAdminRequest::where('status', 'pending')->count(),
    'adminRequests'        => [...], // últimas 20, con sender info
]);
```

### `POST /api/admin-requests` → `Api\AdminRequestsController@store()`

Cualquier usuario autenticado puede enviar. Body: `{ type, subject, body }`. Tipos válidos: `suggestion | create_user | modify_role | other`.

### `PATCH /api/admin-requests/{id}/status` → `Api\AdminRequestsController@updateStatus()`

Solo admin. Body: `{ status: 'resolved' | 'dismissed' }`.

---

### Tabla `enso_admin_requests`

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | bigint PK | |
| `sender_id` | FK `enso_users` | Usuario que envía la solicitud |
| `type` | `suggestion` \| `create_user` \| `modify_role` \| `other` | Tipo |
| `subject` | varchar(200) | Asunto |
| `body` | text | Descripción detallada |
| `status` | `pending` \| `resolved` \| `dismissed` | Estado (default: pending) |
| `created_at`, `updated_at` | timestamps | |

---

### `GET /admin/users` → `Admin\UsersController@index()`

**Query params:** `search`, `role`, `status`, `page`

```php
$query = EnsoUser::query()
    ->whereNull('deleted_at')
    ->with(['activeRoleAssignation.role']);

if ($search = $request->search) {
    $query->where(fn($q) => $q
        ->whereRaw("CONCAT(name, ' ', last_name_1) ILIKE ?", ["%{$search}%"])
        ->orWhere('email', 'ilike', "%{$search}%")
        ->orWhere('dni',   'ilike', "%{$search}%")
    );
}

if ($role = $request->role) {
    $query->whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', $role));
}

// status: 'active' = deleted_at IS NULL, 'inactive' = deleted_at IS NOT NULL
// (hasta que exista columna de estado real en enso_users)
if ($request->status === 'inactive') {
    $query->withTrashed()->whereNotNull('deleted_at');
}

$users = $query->paginate(20);

return Inertia::render('Admin/Directory/Users', [
    'users'          => $users->map(fn($u) => [
        'id'         => (string) $u->id,
        'name'       => $u->fullName(),
        'dni'        => $u->dni ?? '',
        'email'      => $u->email ?? '',
        'role'       => $u->activeRoleAssignation?->role?->name,
        'source'     => $u->source,
        'status'     => $u->deleted_at ? 'inactive' : 'active',
        'lastAccess' => null, // TODO: añadir last_login_at a enso_users
        'location'   => null, // TODO: desde users_data.address si external_user_id existe
    ]),
    'pagination'     => paginationMeta($users),
    'filters'        => $request->only(['search', 'role', 'status']),
    'availableRoles' => EnsoRole::all()->map(fn($r) => ['value' => (string)$r->id, 'label' => $r->name]),
]);
```

---

### `GET /admin/users/create` → `Admin\UsersController@create()`
```php
return Inertia::render('Admin/Directory/UsersCreate', [
    'availableRoles' => EnsoRole::all()->map(fn($r) => ['value' => (string)$r->id, 'label' => $r->name]),
]);
```

---

### `POST /admin/users` → `Admin\UsersController@store()`

**Body:** `name, email, status, roleId, source`

```php
$data = $request->validate([
    'name'   => 'required|string|max:50',
    'email'  => 'required|email|unique:enso_users,email',
    'roleId' => 'required|exists:enso_roles,id',
    'source' => 'required|in:local,ad',
]);

DB::transaction(function () use ($data) {
    $user = EnsoUser::create([
        'name'     => $data['name'],
        'email'    => $data['email'],
        'source'   => $data['source'],
        'password' => $data['source'] === 'local' ? Hash::make(Str::random(16)) : null,
    ]);

    EnsoRoleAssignation::create([
        'role_id'      => $data['roleId'],
        'enso_user_id' => $user->id,
    ]);
});

return redirect('/admin/users')->with('success', 'Usuario creado correctamente.');
```

---

### `PUT /admin/users/{id}` → `Admin\UsersController@update()`

Llamado desde el `UserSlideOver` via Inertia router. Body: `UserSlideOverData`.

```php
// Body: { id, name, email, status, roleId, groups: [{id, name}] }
$data = $request->validate([
    'name'   => 'sometimes|string|max:50',
    'email'  => "sometimes|email|unique:enso_users,email,{$id}",
    'roleId' => 'sometimes|exists:enso_roles,id',
    'groups' => 'sometimes|array',
    'groups.*.id' => 'exists:enso_groups,id',
]);

DB::transaction(function () use ($id, $data) {
    $user = EnsoUser::findOrFail($id);
    $user->update(array_filter(['name' => $data['name'] ?? null, 'email' => $data['email'] ?? null]));

    if (isset($data['roleId'])) {
        // Reemplazar asignación directa
        EnsoRoleAssignation::where('enso_user_id', $id)->delete();
        EnsoRoleAssignation::create(['role_id' => $data['roleId'], 'enso_user_id' => $id]);
    }

    if (isset($data['groups'])) {
        $groupIds = collect($data['groups'])->pluck('id');
        // Sincronizar enso_users_groups
        DB::table('enso_users_groups')->where('user_id', $id)->delete();
        foreach ($groupIds as $gid) {
            DB::table('enso_users_groups')->insert(['user_id' => $id, 'group_id' => $gid, 'created_at' => now(), 'updated_at' => now()]);
        }
    }
});

return back();
```

---

### `DELETE /admin/users/{id}` → `Admin\UsersController@destroy()`
```php
EnsoUser::findOrFail($id)->delete(); // soft delete via deleted_at
return redirect('/admin/users');
```

---

### `GET /admin/groups` → `Admin\GroupsController@index()`

**Query params:** `search`, `stage`, `page`

```php
$query = EnsoGroup::query()
    ->withCount('members') // enso_users_groups
    ->whereNull('deleted_at');

if ($search = $request->search) {
    $query->where('name', 'ilike', "%{$search}%");
}

// 'stage' no existe en enso_groups — necesita columna o derivarse de los cursos de sus miembros
// Por ahora filtrar por nombre si contiene la etapa (workaround hasta que se añada 'stage')

$groups = $query->paginate(20);

return Inertia::render('Admin/Directory/Groups', [
    'groups'          => $groups->map(fn($g) => [
        'id'            => (string) $g->id,
        'name'          => $g->name,
        'studentsCount' => $g->members_count,
        'family'         => null,   // TODO: relación familiar en enso_groups (no existe en esquema actual)
        'stage'         => null,   // TODO: añadir columna stage a enso_groups
        'year'          => null,   // TODO: añadir columna year a enso_groups
    ]),
    'pagination'      => paginationMeta($groups),
    'filters'         => $request->only(['search', 'stage']),
    'availableRoles'  => EnsoRole::all()->map(fn($r) => ['value' => (string)$r->id, 'label' => $r->name]),
    'availableTeachers' => EnsoUser::whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'teacher'))
                            ->get()->map(fn($u) => ['value' => (string)$u->id, 'label' => $u->fullName()]),
]);
```

> **Nota BD:** `enso_groups` no tiene columnas `stage`, `year` ni `family_id`. Añadir migración o devolver `null` por ahora.

---

### `GET /admin/groups/create` → `Admin\GroupsController@create()`
```php
return Inertia::render('Admin/Directory/GroupsCreate', [
    'availableRoles'  => EnsoRole::all()->map(fn($r) => ['value' => (string)$r->id, 'label' => $r->name]),
    'availableTeachers' => EnsoUser::whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'teacher'))
                            ->get()->map(fn($u) => ['value' => (string)$u->id, 'label' => $u->fullName()]),
]);
```

---

### `POST /admin/groups` → `Admin\GroupsController@store()`

**Body:** `name, description, stage, year, teacherId, roleId`

```php
$data = $request->validate([
    'name'        => 'required|string|max:100',
    'description' => 'nullable|string|max:255',
    'stage'       => 'nullable|in:eso,fp,brand',
    'year'        => 'nullable|string|max:20',
    'teacherId'   => 'nullable|exists:enso_users,id',
    'roleId'      => 'nullable|exists:enso_roles,id',
]);

DB::transaction(function () use ($data) {
    $group = EnsoGroup::create([
        'name'        => $data['name'],
        'description' => $data['description'] ?? null,
        // stage, year, family_id → pendiente de migración en enso_groups
    ]);

    // TODO: asignar roleId al grupo cuando exista enso_roles_group_assignations (ver DB_GAPS.md #1)
});

return redirect('/admin/groups');
```

---

### `PUT /admin/groups/{id}` → `Admin\GroupsController@update()`

Llamado desde `GroupSlideOver`. Body: `GroupSlideOverData`.

```php
// Body: { id, name, stage, year, teacherId, familyName, members:[{id,name,email}], roleId, roleName, source }
$data = $request->validate([
    'name'    => 'sometimes|string|max:100',
    'roleId'  => 'sometimes|nullable|exists:enso_roles,id',
    'members' => 'sometimes|array',
    'members.*.id' => 'exists:enso_users,id',
]);

DB::transaction(function () use ($id, $data) {
    $group = EnsoGroup::findOrFail($id);
    $group->update(['name' => $data['name'] ?? $group->name]);

    if (isset($data['members'])) {
        $memberIds = collect($data['members'])->pluck('id');
        DB::table('enso_users_groups')->where('group_id', $id)->delete();
        foreach ($memberIds as $uid) {
            DB::table('enso_users_groups')->insert(['user_id' => $uid, 'group_id' => $id, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    // TODO: asignar roleId cuando exista enso_roles_group_assignations
});

return back();
```

---

### `GET /admin/roles` → `Admin\RolesController@index()`
```php
$roles = EnsoRole::withCount(['slugs', 'assignations'])->get();

return Inertia::render('Admin/Directory/Roles', [
    'roles' => $roles->map(fn($r) => [
        'id'         => (string) $r->id,
        'name'       => strtolower($r->name),  // 'admin','sop','teacher','student','family'
        'label'      => $r->name,
        'slugs'      => $r->slugs->pluck('slug')->toArray(),
        'usersCount' => $r->assignations_count,
        'isSystem'   => true, // todos los roles son de sistema
    ]),
]);
```

---

### `PUT /admin/roles/{id}` → `Admin\RolesController@update()`

Llamado desde `RoleSlideOver`. Actualiza los slugs asignados al rol.

```php
// Body: { id, name, label, slugs:[{id,name,description?}], isSystem }
$data = $request->validate([
    'slugs'       => 'required|array',
    'slugs.*.id'  => 'exists:enso_slugs,id',
]);

DB::transaction(function () use ($id, $data) {
    // Reemplazar slugs del rol (pivot enso_slugs_roles)
    DB::table('enso_slugs_roles')->where('role_id', $id)->delete();
    foreach ($data['slugs'] as $slug) {
        DB::table('enso_slugs_roles')->insert([
            'role_id'    => $id,
            'slug_id'    => $slug['id'],
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
});

return back();
```

---

### `GET /admin/files` → `Admin\FilesController@index()`

**Query params:** `search`, `type`, `tableName`, `page`

```php
$query = EnsoFile::query()->with('owner');

if ($search    = $request->search)    $query->where('name',       'ilike', "%{$search}%");
if ($type      = $request->type)      $query->where('type',       $type);
if ($tableName = $request->tableName) $query->where('table_name', $tableName);

$files = $query->whereNull('deleted_at')->paginate(20);

return Inertia::render('Admin/Files', [
    'files'      => $files->map(fn($f) => [
        'id'              => (string) $f->id,
        'name'            => $f->name,
        'type'            => $f->type ?? 'unknown',
        'size'            => $this->formatBytes($f->size ?? 0),  // helper
        'ownerName'       => $f->owner?->fullName() ?? '—',
        'tableName'       => $f->table_name ?? '—',
        'fkId'            => (string) ($f->fk_id ?? ''),
        'isAutoGenerated' => false,     // TODO: añadir campo a enso_files si necesario
        'uploadedAt'      => $f->created_at?->toDateString(),
        'url'             => Storage::url($f->path),
    ]),
    'pagination' => paginationMeta($files),
    'filters'    => $request->only(['search', 'type', 'tableName']),
]);
```

---

### `GET /settings` → `Admin\SettingsController@index()`
```php
return Inertia::render('Admin/Settings', [
    'tags' => EnsoTag::all()->map(fn($t) => [
        'id'    => (string) $t->id,
        'name'  => $t->name,
        'color' => $t->color,
    ]),
]);
```

Tags CRUD (llamados desde la página de Settings vía fetch o Inertia):
- `POST /settings/tags` → crear tag: `validate([name,color])` → `EnsoTag::create()`
- `PUT /settings/tags/{id}` → actualizar: `validate([name,color])` → `$tag->update()`
- `DELETE /settings/tags/{id}` → eliminar: `$tag->delete()`

---

## 5. SOP — middleware: `['auth', 'role:sop']`

### `GET /sop/dashboard` → `Sop\DashboardController@index()`

Panel principal: **casos SOP activos** (solicitudes de chat `pending_family` + `approved`), ordenadas por actividad reciente.

```php
return Inertia::render('Sop/Dashboard', [
    'activeCases' => EnsoSupportRequest::with(['student', 'latestMessage'])
        ->whereIn('status', ['pending_family', 'approved'])
        ->orderByDesc('updated_at')
        ->limit(10)
        ->get()
        ->map(fn($r) => [
            'id'            => (string) $r->id,
            'studentName'   => $r->student?->fullName(),
            'studentEmail'  => $r->student?->email,
            'status'        => $r->status,
            'lastMessage'   => $r->latestMessage?->content ?? 'Sin mensajes',
            'lastMessageAt' => ...,
            'href'          => '/sop/chat/' . $r->id,
        ]),
]);
```

Quick actions funcionales: Chat de orientación, Nuevo seguimiento, Agendar cita, Ver alumnado, Informes.
Formulario inferior: **AdminRequestForm** (solicitud al administrador con selector de tipo).

---

### `GET /sop/calendar` → `Sop\CalendarController@index()`

Devuelve los días del mes actual con las citas del SOP.

```php
$month = $request->month ?? now()->month;
$year  = $request->year  ?? now()->year;

$start = Carbon::createFromDate($year, $month, 1)->startOfMonth();
$end   = $start->copy()->endOfMonth();

// Citas del SOP en este mes
$appointments = EnsoAppointment::query()
    ->whereHas('attendees', fn($q) => $q->where('user_id', Auth::id()))
    ->whereBetween('start_time', [$start, $end])
    ->with('attendees')
    ->get();

// Construir grid de días
$days = collect();
$cursor = $start->copy()->startOfWeek(Carbon::MONDAY);
while ($cursor->lte($end->copy()->endOfWeek(Carbon::SUNDAY))) {
    $dayAppointments = $appointments->filter(fn($a) => $a->start_time->isSameDay($cursor));
    $days->push([
        'date'           => $cursor->toDateString(),
        'dayNumber'      => $cursor->day,
        'isToday'        => $cursor->isToday(),
        'isCurrentMonth' => $cursor->month === (int)$month,
        'events'         => $dayAppointments->map(fn($a) => [
            'id'    => $a->id,
            'time'  => $a->start_time->format('H:i'),
            'label' => $a->title,
            'theme' => 'default',
        ])->values(),
    ]);
    $cursor->addDay();
}

return Inertia::render('Sop/Calendar', [
    'days'             => $days,
    'currentDateLabel' => $start->isoFormat('MMMM YYYY'), // ej: "Abril 2026"
    'currentMonth'     => (int) $month,
    'currentYear'      => (int) $year,
]);
```

---

### `GET /sop/students` → `Sop\StudentsController@index()`

**Query params:** `search`, `group`, `stage`, `risk`, `page`

> **Filtro de visibilidad:** solo alumnos que pertenecen a grupos donde el SOP está asignado como teacher (`enso_group_teachers`).

```php
$myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id');
$query = EnsoUser::query()
    ->whereHas('ensoRoleAssignations.role', fn($q) => $q->where('name', 'student'))
    ->whereHas('ensoGroups', fn($q) => $q->whereIn('enso_groups.id', $myGroupIds))
    ->whereNull('deleted_at');

if ($search = $request->search) {
    $query->where(fn($q) => $q
        ->whereRaw("CONCAT(name, ' ', last_name_1) ILIKE ?", ["%{$search}%"])
        ->orWhere('dni', 'ilike', "%{$search}%")
    );
}

if ($group = $request->group) {
    $query->whereHas('groups', fn($q) => $q->where('enso_group_id', $group));
}

// stage y risk → pendiente de columnas en BD (ver DB_GAPS.md)

$students = $query->paginate(25);

return Inertia::render('Sop/Cases/Students', [
    'students'   => $students->map(fn($u) => [
        'id'           => (string) $u->id,
        'name'         => $u->fullName(),
        'dni'          => $u->dni ?? '',
        'group'        => $u->primaryGroup()?->name,
        'stage'        => null,          // TODO: desde curso del alumno
        'risk'         => null,          // TODO: desde enso_student_metrics
        'mood'         => null,          // TODO: último mood registrado
        'lastFollowUp' => $u->lastTracking?->tracking_date?->toDateString(),
    ]),
    'pagination' => paginationMeta($students),
    'filters'    => $request->only(['search', 'group', 'stage', 'risk']),
]);
```

---

### `GET /sop/groups` → `Sop\GroupsController@index()`

> **Filtro de visibilidad:** solo grupos donde el SOP está asignado como teacher (`enso_group_teachers`). Read-only — sin PUT/DELETE.

```php
$myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id');
$query = EnsoGroup::whereIn('id', $myGroupIds)->whereNull('deleted_at');
// Mismo shape de props que Admin\GroupsController@index()
// availableRoles y availableTeachers se pasan vacíos (no puede editar)
```

---

### `GET /sop/exercises` → `Sop\ExercisesController@index()`

Ver `Admin\ExercisesController@index()` — mismo shape. No hay diferencias por rol en esta vista.

---

### `GET /sop/collections` → `Sop\CollectionsController@index()`
```php
// SOP puede crear/editar colecciones (canCreate = true)
// Ver Admin\CollectionsController@index() — canCreate: true
```

### `GET /sop/collections/{id}/edit` → `Sop\CollectionsController@edit()`
```php
// Ver Admin\CollectionsController@edit()
// backUrl = '/sop/collections'
```

---

### `GET /sop/chat` → `Sop\ChatController@index()`
```php
// Lista de conversaciones abiertas o pendientes del SOP
// Una "conversación" en el sistema actual es un EnsoMessage thread entre SOP y alumno
// Modelar como: enso_messages con subject = 'chat:{studentId}' o tabla separada (TBD)
// Por ahora devolver estructura vacía compatible con el front

return Inertia::render('Sop/Chat', [
    'conversations'      => [], // TODO: implementar modelo de conversaciones
    'activeConversation' => null,
    'messages'           => [],
    'currentUserId'      => (string) Auth::id(),
]);
```

### `GET /sop/chat/{id}` → `Sop\ChatController@show()`
```php
// Cargar conversación activa + mensajes
// $id = ID de la conversación (del alumno)
// Ver modelo de conversaciones cuando se defina

return Inertia::render('Sop/Chat', [
    'conversations'      => [], // lista completa
    'activeConversation' => [   // conversación activa
        'id'            => $id,
        'studentId'     => ...,
        'studentName'   => ...,
        'studentEmail'  => ...,
        'lastMessage'   => ...,
        'lastMessageAt' => ...,
        'unreadCount'   => 0,
        'status'        => 'approved',
    ],
    'messages'           => [], // mensajes de esta conversación
    'currentUserId'      => (string) Auth::id(),
]);
```

---

## 6. Teacher — middleware: `['auth', 'role:teacher']`

### `GET /teacher/dashboard` → `Teacher\DashboardController@index()`

Panel principal: **alumnos con colecciones pendientes** — para cada alumno de los grupos del teacher, calcula cuántos juegos de colección no ha completado y el % de progreso.

```php
// Lógica:
// 1. managedGroups() con 'ensoUsers' + 'collections.collectionGames' eager loaded
// 2. Por cada alumno → collectionGameIds de sus grupos
// 3. EnsoGameSession::where(student_id)->whereIn(collection_game_id)->distinct → playedCount
// 4. pending = total - played; solo se devuelven alumnos con pending > 0
// 5. Ordenados por pending desc, max 15
return Inertia::render('Teacher/Dashboard', [
    'pendingStudents' => [...], // [{ id, name, group, pending, total, completionPct, href }]
]);
```

Quick actions funcionales: Mis clases (`/teacher/classes`), Mis alumnos (`/teacher/students`), Colecciones (`/teacher/collections`), Mensajes.
Formulario inferior: **AdminRequestForm**.

---

### `GET /teacher/students` → `Teacher\StudentsController@index()`

**Query params:** `search`, `intervention`, `page`

> **Filtro de visibilidad:** solo alumnos de grupos donde el teacher está en `enso_group_teachers`. Read-only.

```php
$teacherGroups = Auth::user()->managedGroups()->pluck('enso_groups.id');

$query = EnsoUser::query()
    ->whereHas('groups', fn($q) => $q->whereIn('enso_group_id', $teacherGroups))
    ->whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'student'))
    ->whereNull('deleted_at');

if ($search = $request->search) {
    $query->where(fn($q) => $q
        ->whereRaw("CONCAT(name, ' ', last_name_1) ILIKE ?", ["%{$search}%"])
        ->orWhere('dni', 'ilike', "%{$search}%")
    );
}

$students = $query->paginate(25);

return Inertia::render('Teacher/MyClass/MyStudents', [
    'students'   => $students->map(fn($u) => [
        'id'           => (string) $u->id,
        'name'         => $u->fullName(),
        'dni'          => $u->dni ?? '',
        'group'        => $u->primaryGroup()?->name,
        'stage'        => null,
        'risk'         => null,          // TODO: desde enso_student_metrics
        'intervention' => null,          // TODO: calcular desde seguimientos recientes
    ]),
    'pagination' => paginationMeta($students),
    'filters'    => $request->only(['search', 'intervention']),
]);
```

---

### `GET /teacher/classes` → `Teacher\ClassesController@index()`

> **Filtro:** solo grupos donde el teacher está en `enso_group_teachers`. Read-only.

```php
$teacherGroups = Auth::user()->managedGroups()
    ->withCount('ensoUsers')
    ->whereNull('deleted_at')
    ->get();

return Inertia::render('Teacher/MyClass/MyClasses', [
    'groups'          => $teacherGroups->map(fn($g) => [
        'id'            => (string) $g->id,
        'name'          => $g->name,
        'studentsCount' => $g->members_count,
        'stage'         => null,
        'year'          => null,
    ]),
    'filters'         => $request->only(['search']),
    'availableRoles'  => [],
    'availableTeachers' => [],
]);
```

---

### `GET /teacher/exercises` → `Teacher\ExercisesController@index()`

Igual que `Admin\ExercisesController@index()`. No hay diferencias de contenido.

---

### `GET /teacher/collections` → `Teacher\CollectionsController@index()`

```php
// Teacher solo puede ver colecciones (canCreate = false)
// Filtrar colecciones asignadas a los cursos de sus alumnos (via enso_collections_courses)
```

---

## 7. Student — middleware: `['auth', 'role:student']`

### `GET /student/dashboard` → `Student\DashboardController@index()`

```php
$student = Auth::user(); // EnsoUser con role = 'student'

// 1. Juegos pendientes: colecciones asignadas al curso del alumno que no ha jugado aún
// enso_collections → enso_collections_courses → course del alumno → enso_collections_games
// LEFT JOIN enso_users_games para excluir los ya jugados

// Obtener course_id del alumno (desde users_courses si es usuario de Monlau)
$courseId = null;
if ($student->external_user_id) {
    $courseId = DB::table('users_courses')
        ->where('user_id', $student->external_user_id)
        ->orderByDesc('created_at')
        ->value('course_id');
}

$pendingGames = [];
if ($courseId) {
    $pendingGames = EnsoCollectionGame::query()
        ->whereHas('collection.courses', fn($q) => $q->where('course_id', $courseId))
        ->whereNotIn('id', function ($q) use ($student) {
            $q->select('game_id')->from('enso_users_games')->where('student_id', $student->id);
        })
        ->with(['game', 'collection'])
        ->limit(12)
        ->get()
        ->map(fn($cg) => [
            'id'             => (string) $cg->id,
            'name'           => $cg->game->name,
            'collectionName' => $cg->collection->name,
            'dueLabel'       => $cg->collection->due_date
                                    ? Carbon::parse($cg->collection->due_date)->diffForHumans()
                                    : 'Sin fecha límite',
            'color'          => null,    // TODO: añadir campo color a enso_games o enso_collections
            'gamePath'       => $cg->game->path, // URL del juego externo
        ]);
}

// 2. Actividad reciente (juegos ya jugados)
$recentGames = DB::table('enso_users_games')
    ->join('enso_collections_games', 'enso_users_games.game_id', '=', 'enso_collections_games.id')
    ->join('enso_games', 'enso_collections_games.game_id', '=', 'enso_games.id')
    ->where('enso_users_games.student_id', $student->id)
    ->orderByDesc('enso_users_games.played_at')
    ->limit(20)
    ->get();

$activityMap = fn($game) => [
    'id'            => (string) $game->game_id,
    'gameName'      => $game->name,
    'subtitle'      => Carbon::parse($game->played_at)->isoFormat('DD MMM'),
    'points'        => max(0, 100 - ($game->num_errors * 10)), // XP estimado
    'pointsVariant' => $game->num_errors === 0 ? 'complete' : ($game->num_errors < 5 ? 'partial' : 'incomplete'),
    'dotColor'      => '#5D44A6',
];

$now = now();
$weekActivity  = $recentGames->filter(fn($g) => Carbon::parse($g->played_at)->gte($now->copy()->subWeek()))->map($activityMap)->values();
$monthActivity = $recentGames->filter(fn($g) => Carbon::parse($g->played_at)->gte($now->copy()->subMonth()))->map($activityMap)->values();

// 3. Mood de hoy (TODO: tabla de moods pendiente)
$todayMood = null;

// Nota: el front renderiza los pendingGames con el componente GameCard (variante 'gamified').
// El shape del array debe mantenerse igual.
return Inertia::render('Student/Dashboard', [
    'studentName'   => $student->fullName(),
    'todayMood'     => $todayMood,
    'pendingGames'  => $pendingGames,
    'weekActivity'  => $weekActivity,
    'monthActivity' => $monthActivity,
]);
```

---

### `POST /student/mood` → `Student\MoodController@store()`
```php
// Body: { mood: 'bad'|'regular'|'good'|'great' }
// TODO: crear tabla enso_student_moods (student_id, mood, date)
// Por ahora no hacer nada o guardar en metadata
$request->validate(['mood' => 'required|in:bad,regular,good,great']);

// EnsoStudentMood::updateOrCreate(
//     ['student_id' => Auth::id(), 'date' => today()],
//     ['mood' => $request->mood]
// );

return back();
```

---

### `GET /student/space` → `Student\SpaceController@index()`
```php
// Estado actual de la solicitud de chat del alumno
// TODO: implementar modelo de conversaciones
// Por ahora devolver estado por defecto

return Inertia::render('Alumn/MySpace', [
    'status'         => 'none',  // 'none'|'pending_family'|'pending_sop'|'approved'|'closed'
    'conversationId' => null,
    'messages'       => [],
    'currentUserId'  => (string) Auth::id(),
    'sopName'        => 'Equipo SOP',
    'sopAvatar'      => null,
]);
```

---

### `POST /student/chat/request` → `Student\ChatController@request()`
```php
// El alumno solicita iniciar un chat con el SOP
// Si tiene familiar legal → estado pasa a 'pending_family'
// Si no tiene familiar → estado pasa directamente a 'pending_sop'

$hasFamily = DB::table('enso_family_student')
    ->where('student_id', Auth::id())
    ->exists();

// Crear/actualizar conversación con status correspondiente
// TODO: implementar cuando exista modelo de conversaciones

return back();
```

---

### `POST /student/game/{collectionGameId}/result` → `Student\GamesController@result()`
```php
// Body: { numErrors: number, duration: number }
// collectionGameId = enso_collections_games.id

$request->validate([
    'numErrors' => 'required|integer|min:0',
    'duration'  => 'required|integer|min:1',
]);

$collectionGame = EnsoCollectionGame::findOrFail($collectionGameId);

DB::table('enso_users_games')->insert([
    'game_id'    => $collectionGame->id,
    'student_id' => Auth::id(),
    'num_errors' => $request->numErrors,
    'duration'   => $request->duration,
    'played_at'  => now(),
]);

// NOTA: con la PK actual (game_id, student_id) solo permite una partida por juego.
// Ver DB_GAPS.md #2 para la corrección necesaria.
// Temporalmente usar updateOrInsert hasta que se corrija el esquema:
// DB::table('enso_users_games')->updateOrInsert(
//     ['game_id' => $cg->id, 'student_id' => Auth::id()],
//     ['num_errors' => ..., 'duration' => ..., 'played_at' => now()]
// );

return back();
```

---

## 8. Familiar — middleware: `['auth', 'role:family']`

### `GET /family/dashboard` → `Family\DashboardController@index()`
```php
$family  = Auth::user();

// Alumno vinculado al familiar
$relation = DB::table('enso_family_student')
    ->where('family_id', $family->id)
    ->first();

$student = $relation ? EnsoUser::find($relation->student_id) : null;

// Solicitudes de chat pendientes de aprobación por este familiar
// TODO: cuando exista modelo de conversaciones
$chatRequests = [];

// Mensajes del inbox del familiar
$messages = EnsoMessage::query()
    ->whereHas('recipients', fn($q) => $q->where('recipient_id', $family->id))
    ->orWhere('sender_id', $family->id)
    ->with('sender')
    ->orderByDesc('sent_at')
    ->get();

$unreadCount = $messages->where('read', false)->count();

return Inertia::render('Family/Dashboard', [
    'student'          => $student ? [
        'id'               => (string) $student->id,
        'name'             => $student->fullName(),
        'group'            => $student->primaryGroup()?->name ?? '—',
        'stage'            => null,
        'relationshipType' => $this->relationTypeName($relation->relationship_type_id),
    ] : null,
    'chatRequests'     => $chatRequests,
    'activeChatExists' => false, // TODO: cuando exista modelo de conversaciones
    // ── Inbox (mismo shape que Shared/Inbox) ──
    'messages'         => $messages->map(fn($m) => [
        'id'          => (string) $m->id,
        'senderName'  => $m->sender?->fullName() ?? '—',
        'senderEmail' => $m->sender?->email ?? '—',
        'time'        => $m->sent_at?->format('H:i') ?? '—',
        'date'        => $m->sent_at?->toDateString() ?? '—',
        'preview'     => Str::limit(strip_tags($m->body), 80),
        'content'     => $m->body ?? '',
        'isStarred'   => false,
        'tab'         => 'inbox',
    ]),
    'unreadCount'      => $unreadCount,
]);
```

---

### `POST /family/chat-requests/{id}/approve` → `Family\ChatController@approve()`
```php
// Aprobar solicitud de chat → estado pasa a 'approved'
// TODO: implementar cuando exista modelo de conversaciones
return back();
```

### `POST /family/chat-requests/{id}/reject` → `Family\ChatController@reject()`
```php
// Rechazar solicitud → estado vuelve a 'none'
// TODO: implementar cuando exista modelo de conversaciones
return back();
```

---

## 9. Shared — middleware: `['auth']`

### `GET /inbox` → `Shared\InboxController@index()`
```php
$userId = Auth::id();

$messages = EnsoMessage::query()
    ->whereHas('recipients', fn($q) => $q->where('recipient_id', $userId))
    ->orWhere('sender_id', $userId)
    ->with('sender')
    ->orderByDesc('sent_at')
    ->get();

$unreadCount = $messages->where('read', false)->count(); // TODO: campo read en enso_messages_recipients

return Inertia::render('Shared/Inbox', [
    'messages'    => $messages->map(fn($m) => [
        'id'          => (string) $m->id,
        'senderName'  => $m->sender?->fullName() ?? '—',
        'senderEmail' => $m->sender?->email ?? '—',
        'time'        => $m->sent_at?->format('H:i') ?? '—',
        'date'        => $m->sent_at?->toDateString() ?? '—',
        'preview'     => Str::limit(strip_tags($m->body), 80),
        'content'     => $m->body ?? '',
        'isStarred'   => false,   // TODO: campo starred en enso_messages_recipients
        'tab'         => 'inbox', // TODO: determinar tab según sender/recipient
    ]),
    'unreadCount' => $unreadCount,
]);
```

---

## 10. Exercises y Collections — Controladores compartidos

> **Importante:** aunque la lógica del front es compartida via templates, el back-end debe usar **renders por rol** (`Admin/Library/Exercises`, `Sop/Library/Exercises`, `Teacher/Library/Exercises`). Los props son idénticos en los tres casos.

---

### `GET /admin/exercises` → `Inertia::render('Admin/Library/Exercises', [...])`
### `GET /sop/exercises`   → `Inertia::render('Sop/Library/Exercises', [...])`
### `GET /teacher/exercises` → `Inertia::render('Teacher/Library/Exercises', [...])`

```php
// Idéntico para los 3 roles
$query = EnsoGame::query();

if ($search = $request->search) {
    $query->where('name', 'ilike', "%{$search}%");
}

if ($category = $request->category) {
    $query->where('category', 'ilike', "%{$category}%");
    // TODO: añadir campo 'category' a enso_games si no existe
}

$games = $query->get();

// Categorías únicas para el filtro desplegable
$categories = EnsoGame::distinct()->pluck('category')
    ->filter()
    ->map(fn($c) => ['value' => $c, 'label' => $c])
    ->values();

return Inertia::render('{Role}/Library/Exercises', [
    'games'      => $games->map(fn($g) => [
        'id'          => (string) $g->id,
        'name'        => $g->name,
        'description' => $g->description ?? '',
        'category'    => $g->category    ?? 'General',
        'path'        => $g->path,        // URL del juego externo (iframe)
    ]),
    'categories' => $categories,
    'filters'    => $request->only(['search', 'category']),
]);
```

---

### `PUT /admin/exercises/{id}` → `Admin\ExercisesController@update()`
### `PUT /sop/exercises/{id}`   → `Sop\ExercisesController@update()`
### `PUT /teacher/exercises/{id}` → `Teacher\ExercisesController@update()`

Llamado desde el `GameSlideOver` cuando se guarda la edición de un juego.

```php
// Body: { name: string, description: string, category: string }
$data = $request->validate([
    'name'        => 'required|string|max:255',
    'description' => 'nullable|string',
    'category'    => 'nullable|string|max:100',
]);

EnsoGame::findOrFail($id)->update($data);

return back();
```

---

### `GET /admin/collections`   → `Inertia::render('Admin/Library/Collections', [...])`
### `GET /sop/collections`     → `Inertia::render('Sop/Library/Collections', [...])`
### `GET /teacher/collections` → `Inertia::render('Teacher/Library/Collections', [...])`

```php
$query = EnsoCollection::query()->withCount('games')->whereNull('deleted_at');

if ($search = $request->search) {
    $query->where('name', 'ilike', "%{$search}%");
}

$collections = $query->get();

return Inertia::render('{Role}/Library/Collections', [
    'collections' => $collections->map(fn($c) => [
        'id'          => (string) $c->id,
        'name'        => $c->name,
        'description' => $c->description ?? '',
        'stages'      => [], // TODO: derivar de courses asignados a la colección
        'gamesCount'  => $c->games_count,
    ]),
    'filters'     => $request->only(['search']),
]);
```

> **Nota:** el prop `canCreate` que controlaba el botón "Nueva Colección" se ha eliminado del template. Si se necesita ocultar ese botón para Teacher, añadir lógica en el wrapper `Pages/Teacher/Library/Collections.tsx` sin tocar el template.

---

### `GET /admin/collections/create`   → `Inertia::render('Admin/Library/CollectionForm', [...])`
### `GET /sop/collections/create`     → `Inertia::render('Sop/Library/CollectionForm', [...])`
### `GET /teacher/collections/create` → `Inertia::render('Teacher/Library/CollectionForm', [...])`

```php
$availableGames = EnsoGame::all()->map(fn($g) => [
    'id'       => (string) $g->id,
    'name'     => $g->name,
    'iconType' => 'box', // TODO: derivar de category/domain
]);

return Inertia::render('{Role}/Library/CollectionForm', [
    'collection'     => null, // null = modo creación
    'availableGames' => $availableGames,
]);
```

---

### `GET /admin/collections/{id}/edit`   → `Inertia::render('Admin/Library/CollectionForm', [...])`
### `GET /sop/collections/{id}/edit`     → `Inertia::render('Sop/Library/CollectionForm', [...])`
### `GET /teacher/collections/{id}/edit` → `Inertia::render('Teacher/Library/CollectionForm', [...])`

```php
$collection = EnsoCollection::with(['games.game', 'tags', 'courses'])->findOrFail($id);

$assignedGameIds = $collection->games->pluck('game_id')->toArray();

$availableGames = EnsoGame::whereNotIn('id', $assignedGameIds)
    ->get()
    ->map(fn($g) => [
        'id'       => (string) $g->id,
        'name'     => $g->name,
        'iconType' => 'box',
    ]);

return Inertia::render('{Role}/Library/CollectionForm', [
    'collection' => [
        'id'          => (string) $collection->id,
        'title'       => $collection->name,
        'description' => $collection->description ?? '',
        'tags'        => $collection->tags->pluck('name')->toArray(),
        'groups'      => $collection->courses->pluck('name')->toArray(),
        'games'       => $collection->games->map(fn($cg) => [
            'id'         => (string) $cg->id,
            'name'       => $cg->game->name,
            'iconType'   => 'box',
            'difficulty' => 'Media', // TODO: campo difficulty en enso_collections_games
            'xp'         => 50,      // TODO: campo xp en enso_collections_games
        ]),
    ],
    'availableGames' => $availableGames,
]);
```

---

### `POST /{role}/collections` → `{Role}\CollectionsController@store()`
### `PUT  /{role}/collections/{id}` → `{Role}\CollectionsController@update()`

```php
// Body: { title, description, tags, groups, games:[{id,...}] }
$data = $request->validate([
    'title'       => 'required|string|max:255',
    'description' => 'nullable|string',
    'games'       => 'required|array',
    'games.*.id'  => 'required|exists:enso_collections_games,id',
]);

DB::transaction(function () use ($id, $data) {
    $collection = EnsoCollection::findOrFail($id); // o ::create() para store
    $collection->update([
        'name'        => $data['title'],
        'description' => $data['description'],
    ]);

    foreach ($data['games'] as $gameData) {
        EnsoCollectionGame::where('id', $gameData['id'])->update([
            'min_errors' => $gameData['minErrors'] ?? null,
            'max_errors' => $gameData['maxErrors'] ?? null,
            'min_time'   => $gameData['minTime']   ?? null,
            'max_time'   => $gameData['maxTime']   ?? null,
        ]);
    }
});

return redirect("/{$role}/collections");
```

---

## 11. API JSON — middleware: `['auth']`

Todos los endpoints JSON devuelven `Content-Type: application/json`.

### `GET /api/users/search?q=` → `Api\SearchController@users()`
```php
$results = EnsoUser::query()
    ->whereRaw("CONCAT(name, ' ', last_name_1) ILIKE ?", ["%{$request->q}%"])
    ->orWhere('email', 'ilike', "%{$request->q}%")
    ->whereNull('deleted_at')
    ->limit(10)
    ->get();

return response()->json(
    $results->map(fn($u) => [
        'value' => (string) $u->id,
        'label' => $u->fullName(),
        'meta'  => ['email' => $u->email],
    ])
);
```

---

### `GET /api/groups/search?q=` → `Api\SearchController@groups()`
```php
$results = EnsoGroup::where('name', 'ilike', "%{$request->q}%")
    ->whereNull('deleted_at')->limit(10)->get();

return response()->json(
    $results->map(fn($g) => ['value' => (string)$g->id, 'label' => $g->name])
);
```

---

### `GET /api/slugs/search?q=` → `Api\SearchController@slugs()`
```php
$results = EnsoSlug::where('slug', 'ilike', "%{$request->q}%")->limit(10)->get();

return response()->json(
    $results->map(fn($s) => [
        'value' => (string) $s->id,
        'label' => $s->slug,
        'meta'  => ['description' => $s->description],
    ])
);
```

---

### `GET /api/users/{id}` → `Api\UsersController@show()`
```php
$user = EnsoUser::with(['activeRoleAssignation.role', 'groups'])->findOrFail($id);

return response()->json([
    'id'     => (string) $user->id,
    'name'   => $user->fullName(),
    'email'  => $user->email ?? '',
    'status' => $user->deleted_at ? 'inactive' : 'active',
    'roleId' => (string) ($user->activeRoleAssignation?->role_id ?? ''),
    'groups' => $user->groups->map(fn($g) => ['id' => (string)$g->id, 'name' => $g->name]),
]);
```

---

### `GET /api/groups/{id}` → `Api\GroupsController@show()`
```php
$group = EnsoGroup::with(['members', 'adGroups'])->findOrFail($id);

return response()->json([
    'id'        => (string) $group->id,
    'name'      => $group->name,
    'stage'     => null,     // TODO: columna stage
    'year'      => null,     // TODO: columna year
    'teacherId'  => '',       // TODO: columna family_id
    'familyName' => '',
    'members'   => $group->members->map(fn($u) => [
        'id'    => (string) $u->id,
        'name'  => $u->fullName(),
        'email' => $u->email ?? '',
    ]),
    'roleId'    => '',       // TODO: enso_roles_group_assignations (ver DB_GAPS.md #1)
    'roleName'  => '',
    'source'    => 'local',
]);
```

---

### `GET /api/roles/{id}` → `Api\RolesController@show()`
```php
$role = EnsoRole::with('slugs')->findOrFail($id);

return response()->json([
    'id'       => (string) $role->id,
    'name'     => strtolower($role->name),
    'label'    => $role->name,
    'slugs'    => $role->slugs->map(fn($s) => [
        'id'          => (string) $s->id,
        'name'        => $s->slug,
        'description' => $s->description,
    ]),
    'isSystem' => true,
]);
```

---

### `GET /api/students/{id}` → `Api\StudentsController@show()`

Llamado al abrir `StudentsSlideOver`. Devuelve la ficha básica + datos laterales.

```php
$student = EnsoUser::findOrFail($id);

$trackingEntries = EnsoSopTracking::where('student_id', $id)
    ->whereNull('deleted_at')
    ->orderByDesc('tracking_date')
    ->get()
    ->map(fn($t) => [
        'id'         => (string) $t->id,
        'date'       => $t->tracking_date?->toDateString(),
        'notes'      => $t->notes ?? '',
        'authorName' => EnsoUser::find($t->created_by)?->fullName() ?? 'Sistema', // TODO: añadir created_by a enso_sop_tracking
    ]);

$files = EnsoFile::where('table_name', 'enso_users')
    ->where('fk_id', $id)
    ->whereNull('deleted_at')
    ->get()
    ->map(fn($f) => [
        'id'              => (string) $f->id,
        'name'            => $f->name,
        'type'            => $f->type ?? 'unknown',
        'size'            => $this->formatBytes($f->size ?? 0),
        'uploadedAt'      => $f->created_at?->toDateString(),
        'isAutoGenerated' => false,
        'url'             => Storage::url($f->path),
    ]);

$familyRelations = DB::table('enso_family_student')
    ->join('enso_users', 'enso_family_student.family_id', '=', 'enso_users.id')
    ->join('enso_relation_types', 'enso_family_student.relationship_type_id', '=', 'enso_relation_types.id')
    ->where('enso_family_student.student_id', $id)
    ->get()
    ->map(fn($r) => [
        'id'               => (string) $r->id,
        'name'             => trim("{$r->name} {$r->last_name_1}"),
        'email'            => $r->email ?? '',
        'relationshipType' => $r->type,
    ]);

return response()->json([
    'student' => [
        'id'        => (string) $student->id,
        'name'      => $student->fullName(),
        'email'     => $student->email ?? '',
        'dni'       => $student->dni ?? '',
        'birthdate' => $student->birthdate?->toDateString() ?? '',
        'group'     => $student->primaryGroup()?->name ?? '—',
        'stage'     => null,  // TODO: desde curso
        'risk'      => null,  // TODO: desde enso_student_metrics
    ],
    'trackingEntries' => $trackingEntries,
    'files'           => $files,
    'familyRelations' => $familyRelations,
]);
```

---

### `POST /api/students/{id}/tracking` → `Api\TrackingController@store()`
```php
// Body: { notes: string }
$data = $request->validate(['notes' => 'required|string|max:5000']);

$entry = EnsoSopTracking::create([
    'student_id'    => $id,
    'tracking_date' => now(),
    'notes'         => $data['notes'],
    // 'created_by' => Auth::id(), // TODO: añadir campo created_by a enso_sop_tracking
]);

return response()->json([
    'id'         => (string) $entry->id,
    'date'       => $entry->tracking_date->toDateString(),
    'notes'      => $entry->notes,
    'authorName' => Auth::user()->fullName(),
]);
```

---

### `POST /api/appointments` → `Api\AppointmentsController@store()`
```php
// Body: AppointmentSlideOverData (sin id)
$data = $request->validate([
    'title'        => 'required|string|max:50',
    'startDate'    => 'required|date',
    'startTime'    => 'required|date_format:H:i',
    'endDate'      => 'required|date',
    'endTime'      => 'required|date_format:H:i',
    'attendees'    => 'required|array',
    'attendees.*.id' => 'exists:enso_users,id',
]);

$appt = DB::transaction(function () use ($data) {
    $appointment = EnsoAppointment::create([
        'title'      => $data['title'],
        'start_time' => Carbon::parse("{$data['startDate']} {$data['startTime']}"),
        'end_time'   => Carbon::parse("{$data['endDate']} {$data['endTime']}"),
    ]);

    foreach ($data['attendees'] as $attendee) {
        DB::table('enso_appt_user')->insert([
            'appt_id' => $appointment->id,
            'user_id' => $attendee['id'],
        ]);
    }

    return $appointment->load('attendees');
});

return response()->json([
    'id'        => (string) $appt->id,
    'title'     => $appt->title,
    'startDate' => $appt->start_time->toDateString(),
    'startTime' => $appt->start_time->format('H:i'),
    'endDate'   => $appt->end_time->toDateString(),
    'endTime'   => $appt->end_time->format('H:i'),
    'attendees' => $appt->attendees->map(fn($u) => ['id' => (string)$u->id, 'name' => $u->fullName()]),
]);
```

---

### `PUT /api/appointments/{id}` → `Api\AppointmentsController@update()`
```php
// Body: AppointmentSlideOverData (con id)
// Validación igual que store(). Actualizar y sincronizar attendees.
$data = $request->validate([/* igual que store */]);

$appt = DB::transaction(function () use ($id, $data) {
    $appointment = EnsoAppointment::findOrFail($id);
    $appointment->update([
        'title'      => $data['title'],
        'start_time' => Carbon::parse("{$data['startDate']} {$data['startTime']}"),
        'end_time'   => Carbon::parse("{$data['endDate']} {$data['endTime']}"),
    ]);

    DB::table('enso_appt_user')->where('appt_id', $id)->delete();
    foreach ($data['attendees'] as $attendee) {
        DB::table('enso_appt_user')->insert(['appt_id' => $id, 'user_id' => $attendee['id']]);
    }

    return $appointment->load('attendees');
});

return response()->json([/* mismo shape que store */]);
```

---

### `DELETE /api/appointments/{id}` → `Api\AppointmentsController@destroy()`
```php
DB::table('enso_appt_user')->where('appt_id', $id)->delete();
EnsoAppointment::findOrFail($id)->delete();
return response()->noContent(); // 204
```

---

### `POST /api/games/{collectionGameId}/result` → `Api\GamesController@result()`

Igual que `Student\GamesController@result()`. Puede ser el mismo controlador o reutilizar la lógica.

---

## 12. Rutas web.php — definición completa

```php
// Auth
Route::get('/login',                   [AuthController::class, 'show'])->name('login');
Route::post('/login',                  [AuthController::class, 'store']);
Route::get('/auth/azure',              [AuthController::class, 'azureRedirect']);
Route::get('/auth/azure/callback',     [AuthController::class, 'azureCallback']);
Route::post('/logout',                 [AuthController::class, 'destroy'])->middleware('auth');

Route::middleware(['auth'])->group(function () {

    // Shared
    Route::get('/inbox', [Shared\InboxController::class, 'index']);

    // Admin
    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('/dashboard',                [Admin\DashboardController::class,    'index']);
        Route::get('/users',                    [Admin\UsersController::class,        'index']);
        Route::get('/users/create',             [Admin\UsersController::class,        'create']);
        Route::post('/users',                   [Admin\UsersController::class,        'store']);
        Route::put('/users/{id}',               [Admin\UsersController::class,        'update']);
        Route::delete('/users/{id}',            [Admin\UsersController::class,        'destroy']);
        Route::get('/groups',                   [Admin\GroupsController::class,       'index']);
        Route::get('/groups/create',            [Admin\GroupsController::class,       'create']);
        Route::post('/groups',                  [Admin\GroupsController::class,       'store']);
        Route::put('/groups/{id}',              [Admin\GroupsController::class,       'update']);
        Route::get('/roles',                    [Admin\RolesController::class,        'index']);
        Route::put('/roles/{id}',               [Admin\RolesController::class,        'update']);
        // NOTA: los roles son fijos del sistema (isSystem=true). No hay ruta DELETE para roles.
        Route::get('/exercises',                [Admin\ExercisesController::class,    'index']);
        Route::put('/exercises/{id}',           [Admin\ExercisesController::class,    'update']);
        Route::get('/collections',              [Admin\CollectionsController::class,  'index']);
        Route::get('/collections/create',       [Admin\CollectionsController::class,  'create']);
        Route::post('/collections',             [Admin\CollectionsController::class,  'store']);
        Route::get('/collections/{id}/edit',    [Admin\CollectionsController::class,  'edit']);
        Route::put('/collections/{id}',         [Admin\CollectionsController::class,  'update']);
        Route::delete('/collections/{id}',      [Admin\CollectionsController::class,  'destroy']);
        Route::get('/files',                    [Admin\FilesController::class,        'index']);
    });

    Route::get('/settings',             [Admin\SettingsController::class,     'index'])->middleware('role:admin');
    Route::post('/settings/tags',       [Admin\SettingsController::class,     'storeTags'])->middleware('role:admin');
    Route::put('/settings/tags/{id}',   [Admin\SettingsController::class,     'updateTag'])->middleware('role:admin');
    Route::delete('/settings/tags/{id}',[Admin\SettingsController::class,     'destroyTag'])->middleware('role:admin');

    // SOP
    Route::prefix('sop')->middleware('role:sop')->group(function () {
        Route::get('/dashboard',                [Sop\DashboardController::class,     'index']);
        Route::get('/calendar',                 [Sop\CalendarController::class,      'index']);
        Route::get('/students',                 [Sop\StudentsController::class,      'index']);
        Route::get('/students/{id}',            [Sop\StudentsController::class,      'show']);    // pendiente
        Route::get('/groups',                   [Sop\GroupsController::class,        'index']);
        Route::put('/groups/{id}',              [Sop\GroupsController::class,        'update']);
        Route::get('/exercises',                [Sop\ExercisesController::class,     'index']);
        Route::put('/exercises/{id}',           [Sop\ExercisesController::class,     'update']);
        Route::get('/collections',              [Sop\CollectionsController::class,   'index']);
        Route::get('/collections/create',       [Sop\CollectionsController::class,   'create']);
        Route::post('/collections',             [Sop\CollectionsController::class,   'store']);
        Route::get('/collections/{id}/edit',    [Sop\CollectionsController::class,   'edit']);
        Route::put('/collections/{id}',         [Sop\CollectionsController::class,   'update']);
        Route::delete('/collections/{id}',      [Sop\CollectionsController::class,   'destroy']);
        Route::get('/chat',                     [Sop\ChatController::class,          'index']);
        Route::get('/chat/{id}',                [Sop\ChatController::class,          'show']);
        Route::get('/reports',                  [Sop\ReportsController::class,       'index']);   // pendiente
    });

    // Teacher
    Route::prefix('teacher')->middleware('role:teacher')->group(function () {
        Route::get('/dashboard',                [Teacher\DashboardController::class, 'index']);
        Route::get('/students',                 [Teacher\StudentsController::class,  'index']);
        Route::get('/students/{id}',            [Teacher\StudentsController::class,  'show']);    // pendiente
        Route::get('/classes',                  [Teacher\ClassesController::class,   'index']);
        Route::get('/exercises',                [Teacher\ExercisesController::class,  'index']);
        Route::put('/exercises/{id}',           [Teacher\ExercisesController::class,  'update']);
        Route::get('/collections',              [Teacher\CollectionsController::class, 'index']);
        Route::get('/collections/create',       [Teacher\CollectionsController::class, 'create']);
        Route::post('/collections',             [Teacher\CollectionsController::class, 'store']);
        Route::get('/collections/{id}/edit',    [Teacher\CollectionsController::class, 'edit']);
        Route::put('/collections/{id}',         [Teacher\CollectionsController::class, 'update']);
    });

    // Student
    Route::prefix('student')->middleware('role:student')->group(function () {
        Route::get('/dashboard',                [Student\DashboardController::class, 'index']);
        Route::get('/space',                    [Student\SpaceController::class,     'index']);
        Route::post('/mood',                    [Student\MoodController::class,      'store']);
        Route::post('/chat/request',            [Student\ChatController::class,      'request']);
        Route::post('/game/{id}/result',        [Student\GamesController::class,     'result']);
    });

    // Family / Familiar
    Route::prefix('family')->middleware('role:family')->group(function () {
        Route::get('/dashboard',                [Family\DashboardController::class,  'index']);
        Route::get('/chat',                     [Family\ChatController::class,       'index']);   // pendiente
        Route::post('/chat-requests/{id}/approve', [Family\ChatController::class,   'approve']);
        Route::post('/chat-requests/{id}/reject',  [Family\ChatController::class,   'reject']);
    });

    // API JSON
    Route::prefix('api')->group(function () {
        Route::get('/users/search',             [Api\SearchController::class,        'users']);
        Route::get('/groups/search',            [Api\SearchController::class,        'groups']);
        Route::get('/slugs/search',             [Api\SearchController::class,        'slugs']);
        Route::get('/users/{id}',               [Api\UsersController::class,         'show']);
        Route::get('/groups/{id}',              [Api\GroupsController::class,        'show']);
        Route::get('/roles/{id}',               [Api\RolesController::class,         'show']);
        Route::get('/students/{id}',            [Api\StudentsController::class,      'show']);
        Route::get('/students/{id}/games',      [Api\StudentsController::class,      'games']);  // pendiente
        Route::get('/students/{id}/alerts',     [Api\StudentsController::class,      'alerts']); // pendiente
        Route::post('/students/{id}/tracking',  [Api\TrackingController::class,      'store']);
        Route::post('/appointments',            [Api\AppointmentsController::class,  'store']);
        Route::put('/appointments/{id}',        [Api\AppointmentsController::class,  'update']);
        Route::delete('/appointments/{id}',     [Api\AppointmentsController::class,  'destroy']);
        Route::post('/games/{id}/result',       [Api\GamesController::class,         'result']);
    });

});
```

---

## 13. Estado de controladores implementados

```
app/Http/Controllers/
├── Auth/
│   ├── AuthController.php             ✅ login local, logout
│   ├── MicrosoftAuthController.php    ✅ OAuth Microsoft, callback, Graph API sync
│   └── ActivationController.php       ✅ showForm, activate
├── Admin/
│   ├── DashboardController.php        ✅
│   ├── UsersController.php            ✅ index, create, show, store, update, destroy
│   ├── GroupsController.php           ✅ index, create, store, update, destroy
│   ├── RolesController.php            ✅ index, update, storeSlag, destroySlug
│   ├── GamesController.php            ✅ index, update  (= ExercisesController)
│   ├── CollectionsController.php      ✅ index, create, edit, store, update, destroy
│   └── StudentReportController.php    ✅ show, createTracking, storeTracking, updateTracking, destroyTracking, destroyFile
├── Sop/
│   ├── DashboardController.php        ✅
│   ├── CalendarController.php         ✅ index, store, update, destroy (citas API)
│   ├── StudentsController.php         ✅ index (filtrado por managedGroups)
│   ├── GroupsController.php           ✅ index, create, store, update, destroy
│   ├── GamesController.php            ✅ index, update
│   ├── CollectionsController.php      ✅ index, create, edit, store, update, destroy
│   ├── ChatController.php             ✅ index, sendMessage, close
│   └── StudentReportController.php    ✅ show, createTracking, storeTracking, updateTracking, destroyTracking, destroyFile
├── Teacher/
│   ├── DashboardController.php        ✅
│   ├── StudentsController.php         ✅ index (filtrado por managedGroups)
│   ├── ClassesController.php          ✅ index
│   ├── GamesController.php            ✅ index
│   ├── CollectionsController.php      ✅ index, edit, update
│   └── StudentReportController.php    ✅ show (solo lectura, sin tracking)
├── Student/
│   ├── DashboardController.php        ✅
│   ├── GamesController.php            ✅ result (guarda sesión vía Inertia)
│   ├── MoodController.php             ✅ store
│   ├── MySpaceController.php          ✅ index (estado del chat)
│   └── SupportRequestController.php   ✅ store, sendMessage, close
├── Family/
│   ├── DashboardController.php        ✅
│   ├── SupportRequestController.php   ✅ approve, reject (chat)
│   └── SessionController.php          ✅ approve, reject (citas)
├── Concerns/
│   └── LoadsStudentReport.php         ✅ trait compartido entre StudentReportControllers
└── Api/
    ├── SearchController.php           ✅ users, groups, adGroups, slugs, collections
    ├── UsersController.php            ✅ show
    ├── GroupsController.php           ✅ show, collections, updateCollections
    ├── RolesController.php            ✅ show
    ├── StudentsController.php         ✅ show, storeTracking, collections, updateCollections
    ├── GamesController.php            ✅ result (JSON — usado por Play.tsx modo iframe)
    ├── GameSessionsController.php     ✅ toggleValidity (PATCH is-valid)
    └── AdminRequestsController.php    ✅ store, updateStatus
```

> **Notas sobre la reorganización respecto al ROUTING.md original:**
> - `AuthController` se dividió en `AuthController` (login local) + `MicrosoftAuthController` (OAuth) + `ActivationController`.
> - `ExercisesController` se implementó como `GamesController` en todos los roles.
> - No hay `InboxController` — el inbox del familiar se gestiona desde `Family/DashboardController`.
> - `CalendarController` (Sop) incluye los endpoints de citas que el routing original ponía en `Api/AppointmentsController`.
> - `StudentReportController` es una adición posterior — no estaba en el diseño original.

---

## 14. TODOs pendientes (estado actual)

Ver `docs/internal/DB_GAPS.md` para detalles de base de datos. Estado actual resumido:

| Item | Estado |
|---|---|
| `enso_groups.teacher_id` | ❌ Pendiente |
| `enso_roles_group_assignations` y `enso_roles_ad_group_assignations` | ❌ Pendiente |
| `enso_user_ad_groups` | ✅ Resuelto |
| Historial de partidas múltiples | ✅ Resuelto (`enso_games_sessions` con id autoincremental) |
| Modelo de conversaciones de chat (`enso_support_requests`, `enso_chat_messages`) | ✅ Implementado |
| `Student/MySpaceController` y `Student/SupportRequestController` | ✅ Implementado |
| `Family/SupportRequestController` y `Family/SessionController` | ✅ Implementado |
| `Sop/ChatController` | ✅ Implementado |
| Ficha del alumno (`StudentReportController` en 3 roles) | ✅ Implementado |
| `AdminRequestsController` | ✅ Implementado |
