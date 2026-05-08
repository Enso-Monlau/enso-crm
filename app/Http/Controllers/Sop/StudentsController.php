<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class StudentsController extends Controller
{
    public function index(Request $request)
    {
        // Grupos donde el usuario SOP es teacher
        $myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id');

        $query = EnsoUser::query()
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
                'id'    => (string) $u->id,
                'name'  => $u->fullName(),
                'dni'   => $u->dni   ?? '',
                'email' => $u->email ?? '',
                'role'  => 'student',
                'source' => $u->source,
                'status' => $u->deleted_at ? 'inactive' : 'active',
            ]),
            'pagination' => [
                'currentPage' => $students->currentPage(),
                'totalItems'  => $students->total(),
                'pageSize'    => $students->perPage(),
            ],
            'filters' => $request->only(['search', 'group', 'stage', 'risk']),
        ]);
    }
}
