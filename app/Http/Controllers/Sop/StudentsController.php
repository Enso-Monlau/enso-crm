<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class StudentsController extends Controller
{
    public function index(Request $request)
    {
        $myGroupIds = DB::table('enso_group_teachers')
            ->where('teacher_id', Auth::id())
            ->pluck('group_id');

        $query = EnsoUser::query()
            ->with(['activeRoleAssignation.role'])
            ->whereHas('ensoRoleAssignations.role', fn($q) => $q->where('name', 'student'))
            ->whereHas('ensoGroups', fn($q) => $q->whereIn('enso_groups.id', $myGroupIds))
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where(fn($q) => $q
                ->whereRaw("CONCAT(COALESCE(name,''), ' ', COALESCE(last_name_1,'')) ILIKE ?", ["%{$search}%"])
                ->orWhere('email', 'ilike', "%{$search}%")
                ->orWhere('dni',   'ilike', "%{$search}%")
            );
        }

        $students = $query->orderByRaw("COALESCE(name,'') ASC")->paginate(25);

        return Inertia::render('Sop/Cases/Students', [
            'students'   => $students->map(fn($u) => [
                'id'         => (string) $u->id,
                'name'       => $u->fullName(),
                'dni'        => $u->dni   ?? '',
                'email'      => $u->email ?? '',
                'role'       => $u->activeRoleAssignation?->role?->name ?? 'student',
                'source'     => $u->source,
                'status'     => $u->deleted_at ? 'inactive' : 'active',
                'lastAccess' => null,
            ]),
            'pagination' => $this->paginationMeta($students),
            'filters'    => $request->only(['search', 'group', 'stage', 'risk']),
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
