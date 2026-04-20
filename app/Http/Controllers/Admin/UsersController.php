<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;
use App\Models\EnsoRoleAssignation;
use App\Models\EnsoUser;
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

        if ($role = $request->role) {
            $query->whereHas('activeRoleAssignation.role', fn ($q) => $q->where('name', $role));
        }

        if ($request->status === 'inactive') {
            $query->withTrashed()->whereNotNull('deleted_at');
        }

        $users = $query->paginate(20);

        return Inertia::render('Admin/Directory/Users', [
            'users'          => $users->map(fn ($u) => [
                'id'         => (string) $u->id,
                'name'       => $u->fullName(),
                'dni'        => $u->dni ?? '',
                'email'      => $u->email ?? '',
                'role'       => $u->activeRoleAssignation?->role?->name,
                'source'     => $u->source,
                'status'     => $u->deleted_at ? 'inactive' : 'active',
                'lastAccess' => null,
            ]),
            'pagination'     => $this->paginationMeta($users),
            'filters'        => $request->only(['search', 'role', 'status']),
            'availableRoles' => EnsoRole::all()->map(fn ($r) => ['value' => (string) $r->id, 'label' => $r->name]),
        ]);
    }

    public function create()
    {
        return Inertia::render('Admin/Directory/UsersCreate', [
            'availableRoles' => EnsoRole::all()->map(fn ($r) => ['value' => (string) $r->id, 'label' => $r->name]),
        ]);
    }

    public function store(Request $request)
    {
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
    }

    public function update(Request $request, string $id)
    {
        $data = $request->validate([
            'name'        => 'sometimes|string|max:50',
            'email'       => "sometimes|email|unique:enso_users,email,{$id}",
            'roleId'      => 'sometimes|exists:enso_roles,id',
            'groups'      => 'sometimes|array',
            'groups.*.id' => 'exists:enso_groups,id',
        ]);

        DB::transaction(function () use ($id, $data) {
            $user = EnsoUser::findOrFail($id);
            $user->update(array_filter([
                'name'  => $data['name']  ?? null,
                'email' => $data['email'] ?? null,
            ]));

            if (isset($data['roleId'])) {
                EnsoRoleAssignation::where('enso_user_id', $id)->delete();
                EnsoRoleAssignation::create(['role_id' => $data['roleId'], 'enso_user_id' => $id]);
            }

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
        });

        return back();
    }

    public function destroy(string $id)
    {
        EnsoUser::findOrFail($id)->delete();
        return redirect('/admin/users');
    }
}
