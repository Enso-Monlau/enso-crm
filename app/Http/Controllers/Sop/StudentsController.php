<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class StudentsController extends Controller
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

        return Inertia::render('Sop/Cases/Students', [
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
            // value = slug para que coincida con lo que devuelve la API y el front compare correctamente
            'availableRoles'        => EnsoRole::all()->map(fn ($r) => ['value' => $r->name, 'label' => $r->name]),
            'availableRelationTypes' => DB::table('enso_relation_types')->get()->map(fn ($rt) => ['value' => (string) $rt->id, 'label' => $rt->type]),
        ]);
    }
}
