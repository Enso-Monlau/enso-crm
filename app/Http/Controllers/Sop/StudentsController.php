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
            ->with(['activeRoleAssignation.role'])
            ->whereHas('activeRoleAssignation.role', function ($q) {
                $q->where('name', 'student');
            });

        // Búsqueda por texto
        if ($search = $request->search) {
            $query->where(fn ($q) => $q
                ->whereRaw("CONCAT(COALESCE(name,''), ' ', COALESCE(last_name_1,'')) ILIKE ?", ["%{$search}%"])
                ->orWhere('email', 'ilike', "%{$search}%")
                ->orWhere('dni',   'ilike', "%{$search}%")
            );
        }

        if ($request->status === 'inactive') {
            $query->withTrashed()->whereNotNull('deleted_at');
        }

        $users = $query->paginate(20);

        return Inertia::render('Sop/Cases/Students', [
            'students' => $users->getCollection()->map(fn ($u) => [
                'id'         => (string) $u->id,
                'name'       => $u->fullName(),
                'dni'        => $u->dni ?? '',
                'email'      => $u->email ?? '',
                'role'       => $u->activeRoleAssignation?->role?->name,
                'source'     => $u->source,
                'status'     => $u->deleted_at ? 'inactive' : 'active',
                'lastAccess' => null,
            ]),
            'pagination' => $this->paginationMeta($users),
            'filters'    => $request->only(['search', 'status']),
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
