# Routing & Controllers — Guía completa de Back-end

Este documento es la referencia principal para el equipo de back-end. Detalla cada ruta, el controlador que la gestiona, la lógica a implementar, los datos a devolver y las reglas de validación.

---

## 1. Cómo funciona Inertia

`app.tsx` resuelve componentes con:
```tsx
resolve: (name) => resolvePageComponent(`./Pages/${name}.tsx`, import.meta.glob('./Pages/**/*.tsx'))
```
El controller Laravel decide qué componente React renderizar. Para páginas compartidas entre roles, varios controllers apuntan al mismo componente pasando props diferentes:
```php
return Inertia::render('Shared/Exercises', $props);
```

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
                'role'        => $user->activeRole()?->name, // 'admin'|'sop'|'teacher'|'student'|'tutor'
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
    'tutor'   => '/family/dashboard',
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

### `GET /auth/azure` → `azureRedirect()`
```php
return Socialite::driver('azure')->redirect();
```

### `GET /auth/azure/callback` → `azureCallback()`
```php
$azureUser = Socialite::driver('azure')->user();

$ensoUser = EnsoUser::firstOrCreate(
    ['email' => $azureUser->getEmail()],
    ['source' => 'ad', 'name' => $azureUser->getName()]
);

Auth::login($ensoUser, true);
return redirect($this->roleRedirect());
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
```php
return Inertia::render('Admin/Dashboard', [
    'totalUsers'   => EnsoUser::whereNull('deleted_at')->count(),
    'totalGames'   => EnsoGame::count(),
    'activeAlerts' => 0, // TODO: cuando exista enso_student_metrics → count risk_level = 'high'
    'systemStatus' => 'ok',
    'logs'         => [], // TODO: leer últimas 20 entradas del log de Laravel o tabla de auditoría
]);
```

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
        'tutor'         => null,   // TODO: relación tutor en enso_groups (no existe en esquema actual)
        'stage'         => null,   // TODO: añadir columna stage a enso_groups
        'year'          => null,   // TODO: añadir columna year a enso_groups
    ]),
    'pagination'      => paginationMeta($groups),
    'filters'         => $request->only(['search', 'stage']),
    'availableRoles'  => EnsoRole::all()->map(fn($r) => ['value' => (string)$r->id, 'label' => $r->name]),
    'availableTutors' => EnsoUser::whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'teacher'))
                            ->get()->map(fn($u) => ['value' => (string)$u->id, 'label' => $u->fullName()]),
]);
```

> **Nota BD:** `enso_groups` no tiene columnas `stage`, `year` ni `tutor_id`. Añadir migración o devolver `null` por ahora.

---

### `GET /admin/groups/create` → `Admin\GroupsController@create()`
```php
return Inertia::render('Admin/Directory/GroupsCreate', [
    'availableRoles'  => EnsoRole::all()->map(fn($r) => ['value' => (string)$r->id, 'label' => $r->name]),
    'availableTutors' => EnsoUser::whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'teacher'))
                            ->get()->map(fn($u) => ['value' => (string)$u->id, 'label' => $u->fullName()]),
]);
```

---

### `POST /admin/groups` → `Admin\GroupsController@store()`

**Body:** `name, description, stage, year, tutorId, roleId`

```php
$data = $request->validate([
    'name'        => 'required|string|max:100',
    'description' => 'nullable|string|max:255',
    'stage'       => 'nullable|in:eso,fp,brand',
    'year'        => 'nullable|string|max:20',
    'tutorId'     => 'nullable|exists:enso_users,id',
    'roleId'      => 'nullable|exists:enso_roles,id',
]);

DB::transaction(function () use ($data) {
    $group = EnsoGroup::create([
        'name'        => $data['name'],
        'description' => $data['description'] ?? null,
        // stage, year, tutor_id → pendiente de migración en enso_groups
    ]);

    // TODO: asignar roleId al grupo cuando exista enso_roles_group_assignations (ver DB_GAPS.md #1)
});

return redirect('/admin/groups');
```

---

### `PUT /admin/groups/{id}` → `Admin\GroupsController@update()`

Llamado desde `GroupSlideOver`. Body: `GroupSlideOverData`.

```php
// Body: { id, name, stage, year, tutorId, tutorName, members:[{id,name,email}], roleId, roleName, source }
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
        'name'       => strtolower($r->name),  // 'admin','sop','teacher','student','tutor'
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
```php
// Alumnos con nivel de riesgo alto
// TODO: cuando exista enso_student_metrics, hacer JOIN
// Por ahora devolver array vacío
$riskAlerts = []; // EnsoUser::whereHas('metrics', fn($q) => $q->where('risk_level','high'))->limit(20)->get()

return Inertia::render('Sop/Dashboard', [
    'riskAlerts' => collect($riskAlerts)->map(fn($u) => [
        'id'    => $u->id,
        'name'  => $u->fullName(),
        'email' => $u->email,
        'level' => 'error',  // TODO: desde metrics.risk_level → mapear a 'error'|'warning'|'success'
        'href'  => "/sop/students/{$u->id}",
    ]),
]);
```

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

```php
$query = EnsoUser::query()
    ->whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'student'))
    ->whereNull('deleted_at')
    ->with(['groups', 'lastTracking']);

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

Mismo shape que `Admin\GroupsController@index()` con mismos props. Reutilizar lógica.

```php
// Idéntico a Admin\GroupsController@index()
// Diferencia: ruta de guardado → '/sop/groups/{id}'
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
```php
// Alumnos de los grupos del teacher con sus niveles de alerta
$teacherGroups = EnsoGroup::whereHas('members', fn($q) => $q->where('user_id', Auth::id()))->pluck('id');

$students = EnsoUser::query()
    ->whereHas('groups', fn($q) => $q->whereIn('enso_group_id', $teacherGroups))
    ->whereHas('activeRoleAssignation.role', fn($q) => $q->where('name', 'student'))
    ->whereNull('deleted_at')
    ->limit(30)
    ->get();

return Inertia::render('Teacher/Dashboard', [
    'todayStudents' => $students->map(fn($u) => [
        'id'    => $u->id,
        'name'  => $u->fullName(),
        'email' => $u->email,
        'group' => $u->primaryGroup()?->name ?? '—',
        'level' => 'success',   // TODO: desde enso_student_metrics.risk_level
        'href'  => "/teacher/students/{$u->id}",
    ]),
]);
```

---

### `GET /teacher/students` → `Teacher\StudentsController@index()`

**Query params:** `search`, `intervention`, `page`

```php
$teacherGroups = EnsoGroup::whereHas('members', fn($q) => $q->where('user_id', Auth::id()))->pluck('id');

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
```php
$teacherGroups = EnsoGroup::query()
    ->whereHas('members', fn($q) => $q->where('user_id', Auth::id()))
    ->withCount('members')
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
    'availableTutors' => [],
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

return Inertia::render('Alumn/Dashboard', [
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
    'status'         => 'none',  // 'none'|'pending_tutor'|'pending_sop'|'approved'|'closed'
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
// Si tiene tutor legal → estado pasa a 'pending_tutor'
// Si no tiene tutor → estado pasa directamente a 'pending_sop'

$hasTutor = DB::table('enso_tutor_student')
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

## 8. Tutor — middleware: `['auth', 'role:tutor']`

### `GET /family/dashboard` → `Family\DashboardController@index()`
```php
$tutor   = Auth::user();

// Alumno vinculado al tutor
$relation = DB::table('enso_tutor_student')
    ->where('tutor_id', $tutor->id)
    ->first();

$student = $relation ? EnsoUser::find($relation->student_id) : null;

// Solicitudes de chat pendientes de aprobación por este tutor
// TODO: cuando exista modelo de conversaciones
$chatRequests = [];

return Inertia::render('Tutor/Dashboard', [
    'student'          => $student ? [
        'id'               => (string) $student->id,
        'name'             => $student->fullName(),
        'group'            => $student->primaryGroup()?->name ?? '—',
        'stage'            => null,
        'relationshipType' => $this->relationTypeName($relation->relationship_type_id),
    ] : null,
    'chatRequests'     => $chatRequests,
    'activeChatExists' => false, // TODO: cuando exista modelo de conversaciones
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

### `GET /admin/exercises` = `GET /sop/exercises` = `GET /teacher/exercises`
### → `{Role}\ExercisesController@index()`

```php
// Idéntico para los 3 roles
$query = EnsoGame::query();

if ($search = $request->search) {
    $query->where('name', 'ilike', "%{$search}%");
}

if ($domain = $request->domain) {
    // TODO: añadir campo 'domain' a enso_games
    // Por ahora filtrar por descripción como workaround
    $query->where('description', 'ilike', "%{$domain}%");
}

$games = $query->paginate(20);

return Inertia::render('Shared/Exercises', [
    'games'      => $games->map(fn($g) => [
        'id'          => (string) $g->id,
        'name'        => $g->name,
        'description' => $g->description,
        'domain'      => null, // TODO: añadir campo domain a enso_games
    ]),
    'pagination' => paginationMeta($games),
    'filters'    => $request->only(['search', 'domain']),
]);
```

> **Nota BD:** `enso_games` no tiene campo `domain`. Añadir columna `domain VARCHAR(50)` para clasificar juegos por dominio cognitivo.

---

### `GET /{role}/collections` → `{Role}\CollectionsController@index()`

```php
$canCreate = in_array(Auth::user()->activeRole()->name, ['admin', 'sop']);

$query = EnsoCollection::query()->withCount('games')->whereNull('deleted_at');

if ($search = $request->search) {
    $query->where('name', 'ilike', "%{$search}%");
}

$collections = $query->paginate(20);

return Inertia::render('Shared/Collections', [
    'collections' => $collections->map(fn($c) => [
        'id'          => (string) $c->id,
        'name'        => $c->name,
        'description' => $c->description ?? '',
        'stages'      => [], // TODO: derivar de courses asignados a esta colección
        'gamesCount'  => $c->games_count,
        'dueDate'     => $c->due_date?->toDateString(),
    ]),
    'pagination'  => paginationMeta($collections),
    'filters'     => $request->only(['search']),
    'canCreate'   => $canCreate,
]);
```

---

### `GET /{role}/collections/{id}/edit` → `{Role}\CollectionsController@edit()`

```php
$collection = EnsoCollection::with(['games.game', 'tags', 'courses'])->findOrFail($id);

$backUrl = match(Auth::user()->activeRole()->name) {
    'admin' => '/admin/collections',
    'sop'   => '/sop/collections',
    default => '/teacher/collections',
};

return Inertia::render('Shared/CollectionEdit', [
    'collection' => [
        'id'          => (string) $collection->id,
        'name'        => $collection->name,
        'description' => $collection->description ?? '',
        'tags'        => $collection->tags->pluck('name')->toArray(),
        'groups'      => $collection->courses->pluck('name')->toArray(),
        'games'       => $collection->games->map(fn($cg) => [
            'id'         => (string) $cg->id,
            'gameId'     => (string) $cg->game_id,
            'name'       => $cg->game->name,
            'iconType'   => 'box',
            'minErrors'  => $cg->min_errors,
            'maxErrors'  => $cg->max_errors,
            'minTime'    => $cg->min_time,
            'maxTime'    => $cg->max_time,
            'difficulty' => 'Media',  // TODO: añadir campo difficulty a enso_collections_games
            'xp'         => 50,       // TODO: añadir campo xp a enso_collections_games
        ]),
    ],
    'backUrl' => $backUrl,
]);
```

---

### `PUT /{role}/collections/{id}` → `{Role}\CollectionsController@update()`
```php
$data = $request->validate([
    'name'        => 'required|string|max:255',
    'description' => 'nullable|string',
    'games'       => 'required|array',
    'games.*.id'  => 'required|exists:enso_collections_games,id',
]);

DB::transaction(function () use ($id, $data) {
    $collection = EnsoCollection::findOrFail($id);
    $collection->update([
        'name'        => $data['name'],
        'description' => $data['description'],
    ]);

    // Actualizar parámetros de cada juego en la colección
    foreach ($data['games'] as $gameData) {
        EnsoCollectionGame::where('id', $gameData['id'])->update([
            'min_errors' => $gameData['minErrors'] ?? null,
            'max_errors' => $gameData['maxErrors'] ?? null,
            'min_time'   => $gameData['minTime']   ?? null,
            'max_time'   => $gameData['maxTime']   ?? null,
        ]);
    }
});

return back();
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
    'tutorId'   => '',       // TODO: columna tutor_id
    'tutorName' => '',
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

$familyRelations = DB::table('enso_tutor_student')
    ->join('enso_users', 'enso_tutor_student.tutor_id', '=', 'enso_users.id')
    ->join('enso_relation_types', 'enso_tutor_student.relationship_type_id', '=', 'enso_relation_types.id')
    ->where('enso_tutor_student.student_id', $id)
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
        Route::get('/collections',              [Admin\CollectionsController::class,  'index']);
        Route::get('/collections/{id}/edit',    [Admin\CollectionsController::class,  'edit']);
        Route::put('/collections/{id}',         [Admin\CollectionsController::class,  'update']);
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
        Route::get('/collections',              [Sop\CollectionsController::class,   'index']);
        Route::get('/collections/{id}/edit',    [Sop\CollectionsController::class,   'edit']);
        Route::put('/collections/{id}',         [Sop\CollectionsController::class,   'update']);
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
        Route::get('/exercises',                [Teacher\ExercisesController::class, 'index']);
        Route::get('/collections',              [Teacher\CollectionsController::class,'index']);
    });

    // Student
    Route::prefix('student')->middleware('role:student')->group(function () {
        Route::get('/dashboard',                [Student\DashboardController::class, 'index']);
        Route::get('/space',                    [Student\SpaceController::class,     'index']);
        Route::post('/mood',                    [Student\MoodController::class,      'store']);
        Route::post('/chat/request',            [Student\ChatController::class,      'request']);
        Route::post('/game/{id}/result',        [Student\GamesController::class,     'result']);
    });

    // Family / Tutor
    Route::prefix('family')->middleware('role:tutor')->group(function () {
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

## 13. Controladores a crear — lista completa

```
app/Http/Controllers/
├── AuthController.php
├── Admin/
│   ├── DashboardController.php
│   ├── UsersController.php
│   ├── GroupsController.php
│   ├── RolesController.php
│   ├── ExercisesController.php
│   ├── CollectionsController.php
│   ├── FilesController.php
│   └── SettingsController.php
├── Sop/
│   ├── DashboardController.php
│   ├── CalendarController.php
│   ├── StudentsController.php
│   ├── GroupsController.php
│   ├── ExercisesController.php
│   ├── CollectionsController.php
│   ├── ChatController.php
│   └── ReportsController.php          ← pendiente
├── Teacher/
│   ├── DashboardController.php
│   ├── StudentsController.php
│   ├── ClassesController.php
│   ├── ExercisesController.php
│   └── CollectionsController.php
├── Student/
│   ├── DashboardController.php
│   ├── SpaceController.php
│   ├── MoodController.php
│   ├── ChatController.php
│   └── GamesController.php
├── Family/
│   ├── DashboardController.php
│   └── ChatController.php
├── Shared/
│   └── InboxController.php
└── Api/
    ├── SearchController.php
    ├── UsersController.php
    ├── GroupsController.php
    ├── RolesController.php
    ├── StudentsController.php
    ├── TrackingController.php
    ├── AppointmentsController.php
    └── GamesController.php
```

---

## 14. TODOs pendientes de BD (resumen rápido)

Ver `docs/DB_GAPS.md` para detalles completos. Los que bloquean el back-end ahora mismo:

| Columna / Tabla faltante | Usada en |
|---|---|
| `enso_groups.stage`, `.year`, `.tutor_id` | Groups controllers, GroupSlideOver |
| `enso_games.domain` | Exercises controllers (filtro por dominio) |
| `enso_collections_games.difficulty`, `.xp` | CollectionEdit |
| `enso_student_metrics` (tabla) | Riesgo en dashboard, students list |
| `enso_roles_group_assignations` (tabla) | GroupSlideOver pestaña "role" |
| `enso_users.last_login_at` | Users list columna lastAccess |
| `enso_sop_tracking.created_by` | TrackingController@store, authorName |
| Modelo de conversaciones de chat | Sop/Chat, Alumn/MySpace, Tutor/Dashboard |
