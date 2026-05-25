<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use App\Models\EnsoRole;
use App\Models\EnsoUser;
use App\Services\ActivationService;
use App\Support\Phone;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;

class UsersController extends Controller
{
    public function index(Request $request)
    {
        $query = EnsoUser::query()
            ->with(['ensoGroups.roleAssignation.role']);

        if ($search = $request->search) {
            $query->where(fn ($q) => $q
                ->whereRaw("CONCAT(COALESCE(name,''), ' ', COALESCE(last_name_1,'')) ILIKE ?", ["%{$search}%"])
                ->orWhere('email', 'ilike', "%{$search}%")
            );
        }

        if ($roles = $request->roles) {
            $roleList = array_filter(explode(',', $roles));
            $query->whereHas('ensoGroups.roleAssignation.role', fn ($q) => $q->whereIn('name', $roleList));
        } elseif ($role = $request->role) {
            $query->whereHas('ensoGroups.roleAssignation.role', fn ($q) => $q->where('name', $role));
        }

        if ($statuses = $request->input('statuses')) {
            $statusList = array_filter(explode(',', $statuses));
            if (in_array('inactive', $statusList) && in_array('active', $statusList)) {
                $query->withTrashed();
            } elseif (in_array('inactive', $statusList)) {
                $query->withTrashed()->whereNotNull('deleted_at');
            }
        }

        $users = $query->latest()->paginate(10);

        return Inertia::render('Admin/Directory/Users', [
            'users'          => $users->map(fn ($u) => [
                'id'         => (string) $u->id,
                'name'       => $u->fullName(),
                'email'      => $u->email ?? '',
                'role'       => $u->activeRole()?->name,
                'source'     => $u->source,
                'status'     => $u->status,
                'lastAccess' => null,
            ]),
            'pagination'     => $this->paginationMeta($users),
            'filters'        => $request->only(['search', 'roles', 'statuses']),
            // value = role slug, label = system group name for the role picker
            'availableRoles'        => EnsoGroup::system()->with('roleAssignation.role')->orderBy('name')->get()
                ->map(fn ($g) => ['value' => $g->roleAssignation?->role?->name ?? '', 'label' => $g->name])
                ->filter(fn ($r) => $r['value'] !== '')
                ->values(),
            'availableRelationTypes' => DB::table('enso_relation_types')->orderBy('type')->get()->map(fn ($rt) => ['value' => (string) $rt->id, 'label' => $rt->type]),
        ]);
    }

    public function create()
    {
        return Inertia::render('Admin/Directory/UsersCreate', [
            'availableRoles'        => EnsoGroup::system()->with('roleAssignation.role')->orderBy('name')->get()
                ->map(fn ($g) => ['value' => $g->roleAssignation?->role?->name ?? '', 'label' => $g->name])
                ->filter(fn ($r) => $r['value'] !== '')
                ->values(),
            'availableRelationTypes' => DB::table('enso_relation_types')->orderBy('type')->get()->map(fn ($rt) => ['value' => (string) $rt->id, 'label' => $rt->type]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'          => 'required|string|max:50',
            'email'         => 'required|email',
            'roleId'        => 'required|exists:enso_roles,name',
            'last_name_1'   => 'required|string',
            'last_name_2'   => 'nullable|string',
            'phone_number'  => 'nullable|string',
            'birthdate'     => 'required|date|before:today',
        ]);

        $data['phone_number'] = Phone::normalize($data['phone_number']);

        // Si ya existe un usuario activo (no borrado) con ese email, error normal.
        if (EnsoUser::where('email', $data['email'])->exists()) {
            return back()->withErrors(['email' => 'Ya existe un usuario con este correo electrónico.'])->withInput();
        }

        // Si existe un usuario soft-deleted con ese email, lo restauramos y reenviamos la invitación.
        $deleted = EnsoUser::withTrashed()
            ->where('email', $data['email'])
            ->whereNotNull('deleted_at')
            ->first();

        if ($deleted) {
            DB::transaction(function () use ($deleted, $data) {
                $deleted->restore();
                $deleted->update([
                    'name'         => $data['name'],
                    'last_name_1'  => $data['last_name_1'],
                    'last_name_2'  => $data['last_name_2'] ?? null,
                    'phone_number' => $data['phone_number'] ?? null,
                    'birthdate'    => $data['birthdate'],
                    'status'       => 'pending',
                ]);

                $this->assignSystemGroup($deleted->id, $data['roleId']);
                app(ActivationService::class)->createActivationFlow($deleted);
            });

            return redirect('/admin/users')->with('success', 'Usuario restaurado y nueva invitación enviada.');
        }

        // Caso normal: crear usuario nuevo.
        DB::transaction(function () use ($data) {
            $user = EnsoUser::create([
                'name'         => $data['name'],
                'email'        => $data['email'],
                'source'       => 'local',
                'last_name_1'  => $data['last_name_1'],
                'last_name_2'  => $data['last_name_2'] ?? null,
                'phone_number' => $data['phone_number'] ?? null,
                'birthdate'    => $data['birthdate'],
                'status'       => 'pending',
            ]);

            $this->assignSystemGroup($user->id, $data['roleId']);
            app(ActivationService::class)->createActivationFlow($user);
        });

        return redirect('/admin/users')->with('success', 'Usuario creado correctamente.');
    }

    public function update(Request $request, string $id)
    {
        $data = $request->validate([
            'name'        => 'sometimes|string|max:50',
            'email'       => "sometimes|email|unique:enso_users,email,{$id}",
            'status'      => 'sometimes|in:active,inactive',
            'roleId'      => 'sometimes|exists:enso_roles,name',
            'phone_number'=> 'sometimes|nullable|string|max:20',
            'birthdate'   => 'sometimes|nullable|date|before:today',
            'groups'               => 'sometimes|array',
            'groups.*.id'          => 'exists:enso_groups,id',
            'managedGroups'        => 'sometimes|array',
            'managedGroups.*.id'   => 'exists:enso_groups,id',
            'guardians'                    => 'sometimes|array',
            'guardians.*.id'               => 'exists:enso_users,id',
            'guardians.*.relationTypeId'   => 'required_with:guardians|exists:enso_relation_types,id',
            'students'                  => 'sometimes|array',
            'students.*.id'             => 'exists:enso_users,id',
            'students.*.relationTypeId' => 'required_with:students|exists:enso_relation_types,id',
        ]);

        if (array_key_exists('phone_number', $data)) {
            $data['phone_number'] = Phone::normalize($data['phone_number']);
        }

        DB::transaction(function () use ($id, $data) {
            $user = EnsoUser::withTrashed()->findOrFail($id);

            // Campos básicos
            $fields = array_filter([
                'name'         => $data['name']         ?? null,
                'email'        => $data['email']        ?? null,
                'phone_number' => $data['phone_number'] ?? null,
                'birthdate'    => $data['birthdate']    ?? null,
            ], fn ($v) => $v !== null);

            if ($fields) {
                $user->update($fields);
            }

            // Estado (soft delete / restore)
            if (isset($data['status'])) {
                if ($data['status'] === 'inactive' && ! $user->trashed()) {
                    $user->delete();
                } elseif ($data['status'] === 'active' && $user->trashed()) {
                    $user->restore();
                }
            }

            // Rol: move user between system groups
            if (isset($data['roleId'])) {
                $this->assignSystemGroup($id, $data['roleId']);
            }

            // Grupos (non-system, source='direct' only — AD memberships are managed by SSO)
            if (isset($data['groups'])) {
                $groupIds  = collect($data['groups'])->pluck('id');
                $systemIds = EnsoGroup::system()->pluck('id');
                DB::table('enso_users_groups')
                    ->where('user_id', $id)
                    ->whereNotIn('group_id', $systemIds)
                    ->where('source', 'direct')
                    ->delete();
                foreach ($groupIds as $gid) {
                    DB::table('enso_users_groups')->updateOrInsert(
                        ['user_id' => $id, 'group_id' => $gid],
                        ['source' => 'direct', 'created_at' => now(), 'updated_at' => now()]
                    );
                }
            }

            // Grupos administrados (profesor — tabla pivot enso_group_teachers)
            if (isset($data['managedGroups'])) {
                $managedIds = collect($data['managedGroups'])->pluck('id')->map(fn($v) => (int) $v)->all();
                $user->managedGroups()->sync($managedIds);
            }

            // Familiares legales (el usuario editado es alumno)
            if (isset($data['guardians'])) {
                DB::table('enso_family_student')->where('student_id', $id)->delete();
                foreach ($data['guardians'] as $guardian) {
                    DB::table('enso_family_student')->insert([
                        'student_id'           => $id,
                        'family_id'            => $guardian['id'],
                        'relationship_type_id' => $guardian['relationTypeId'],
                        'created_at'           => now(),
                        'updated_at'           => now(),
                    ]);
                }
            }

            // Alumnos (el usuario editado es familiar legal)
            if (isset($data['students'])) {
                DB::table('enso_family_student')->where('family_id', $id)->delete();
                foreach ($data['students'] as $student) {
                    DB::table('enso_family_student')->insert([
                        'student_id'           => $student['id'],
                        'family_id'            => $id,
                        'relationship_type_id' => $student['relationTypeId'],
                        'created_at'           => now(),
                        'updated_at'           => now(),
                    ]);
                }
            }
        });

        return back();
    }

    public function destroy(string $id)
    {
        EnsoUser::findOrFail($id)->delete();
    }

    private function assignSystemGroup(int|string $userId, string $roleSlug): void
    {
        $role = EnsoRole::where('name', $roleSlug)->first();
        if (!$role) return;

        $newGroup = EnsoGroup::system()
            ->whereHas('roleAssignation', fn ($q) => $q->where('role_id', $role->id))
            ->first();
        if (!$newGroup) return;

        // Remove user from all system groups, then join the new one
        $systemIds = EnsoGroup::system()->pluck('id');
        DB::table('enso_users_groups')
            ->where('user_id', $userId)
            ->whereIn('group_id', $systemIds)
            ->delete();

        DB::table('enso_users_groups')->insert([
            'user_id'    => $userId,
            'group_id'   => $newGroup->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    protected function paginationMeta($paginator): array
    {
        return [
            'currentPage' => $paginator->currentPage(),
            'totalItems'  => $paginator->total(),
            'pageSize'    => $paginator->perPage(),
        ];
    }
}
