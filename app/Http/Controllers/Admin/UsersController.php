<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;
use App\Models\EnsoRoleAssignation;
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
            ->with(['activeRoleAssignation.role']);

        if ($search = $request->search) {
            $query->where(fn ($q) => $q
                ->whereRaw("CONCAT(COALESCE(name,''), ' ', COALESCE(last_name_1,'')) ILIKE ?", ["%{$search}%"])
                ->orWhere('email', 'ilike', "%{$search}%")
                ->orWhere('dni',   'ilike', "%{$search}%")
            );
        }

        if ($roles = $request->roles) {
            $roleList = array_filter(explode(',', $roles));
            $query->whereHas('activeRoleAssignation.role', fn ($q) => $q->whereIn('name', $roleList));
        } elseif ($role = $request->role) {
            $query->whereHas('activeRoleAssignation.role', fn ($q) => $q->where('name', $role));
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
                'dni'        => $u->dni ?? '',
                'email'      => $u->email ?? '',
                'role'       => $u->activeRoleAssignation?->role?->name,
                'source'     => $u->source,
                'status'     => $u->status,
                'lastAccess' => null,
            ]),
            'pagination'     => $this->paginationMeta($users),
            'filters'        => $request->only(['search', 'roles', 'statuses']),
            // value = slug para que coincida con lo que devuelve la API y el front compare correctamente
            'availableRoles'        => EnsoRole::orderBy('name')->get()->map(fn ($r) => ['value' => $r->name, 'label' => $r->name]),
            'availableRelationTypes' => DB::table('enso_relation_types')->orderBy('type')->get()->map(fn ($rt) => ['value' => (string) $rt->id, 'label' => $rt->type]),
        ]);
    }

    public function create()
    {
        return Inertia::render('Admin/Directory/UsersCreate', [
            'availableRoles'        => EnsoRole::orderBy('name')->get()->map(fn ($r) => ['value' => $r->name, 'label' => $r->name]),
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

                $role = EnsoRole::where('name', $data['roleId'])->firstOrFail();
                EnsoRoleAssignation::where('enso_user_id', $deleted->id)->delete();
                EnsoRoleAssignation::create([
                    'role_id'      => $role->id,
                    'enso_user_id' => $deleted->id,
                ]);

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

            $role = EnsoRole::where('name', $data['roleId'])->firstOrFail();
            EnsoRoleAssignation::create([
                'role_id'      => $role->id,
                'enso_user_id' => $user->id,
            ]);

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
            'location'    => 'sometimes|nullable|string|max:100',
            'groups'               => 'sometimes|array',
            'groups.*.id'          => 'exists:enso_groups,id',
            'managedGroups'        => 'sometimes|array',
            'managedGroups.*.id'   => 'exists:enso_groups,id',
            'tutors'                    => 'sometimes|array',
            'tutors.*.id'               => 'exists:enso_users,id',
            'tutors.*.relationTypeId'   => 'required_with:tutors|exists:enso_relation_types,id',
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

            // location puede no existir como columna; lo intentamos de forma segura
            if (array_key_exists('location', $data)) {
                $fields['location'] = $data['location'];
            }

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

            // Rol
            if (isset($data['roleId'])) {
                $role = EnsoRole::where('name', $data['roleId'])->firstOrFail();
                EnsoRoleAssignation::where('enso_user_id', $id)->delete();
                EnsoRoleAssignation::create(['role_id' => $role->id, 'enso_user_id' => $id]);
            }

            // Grupos
            if (isset($data['groups'])) {
                $groupIds = collect($data['groups'])->pluck('id');
                DB::table('enso_users_groups')->where('user_id', $id)->delete();
                foreach ($groupIds as $gid) {
                    DB::table('enso_users_groups')->insert([
                        'user_id'    => $id,
                        'group_id'   => $gid,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Grupos administrados (profesor — tabla pivot enso_group_teachers)
            if (isset($data['managedGroups'])) {
                $managedIds = collect($data['managedGroups'])->pluck('id')->map(fn($v) => (int) $v)->all();
                $user->managedGroups()->sync($managedIds);
            }

            // Tutores (el usuario editado es alumno)
            if (isset($data['tutors'])) {
                DB::table('enso_tutor_student')->where('student_id', $id)->delete();
                foreach ($data['tutors'] as $tutor) {
                    DB::table('enso_tutor_student')->insert([
                        'student_id'           => $id,
                        'tutor_id'             => $tutor['id'],
                        'relationship_type_id' => $tutor['relationTypeId'],
                        'created_at'           => now(),
                        'updated_at'           => now(),
                    ]);
                }
            }

            // Alumnos (el usuario editado es tutor)
            if (isset($data['students'])) {
                DB::table('enso_tutor_student')->where('tutor_id', $id)->delete();
                foreach ($data['students'] as $student) {
                    DB::table('enso_tutor_student')->insert([
                        'student_id'           => $student['id'],
                        'tutor_id'             => $id,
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

    protected function paginationMeta($paginator): array
    {
        return [
            'currentPage' => $paginator->currentPage(),
            'totalItems'  => $paginator->total(),
            'pageSize'    => $paginator->perPage(),
        ];
    }
}
