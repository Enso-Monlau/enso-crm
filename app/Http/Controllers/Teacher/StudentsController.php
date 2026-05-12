<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Inertia\Inertia;
use Illuminate\Http\Request;

class StudentsController extends Controller
{
    public function index(Request $request)
    {
        $myGroupIds = $this->myManagedGroupIds();

        $query = EnsoUser::query()
            ->with(['activeRoleAssignation.role', 'ensoGroups', 'todayMood', 'studentMetric'])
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

        $students = $query->orderByRaw("COALESCE(name,'') ASC")->paginate(10);

        return Inertia::render('Teacher/MyClass/MyStudents', [
            'students'   => $students->map(fn($u) => [
                'id'         => (string) $u->id,
                'name'       => $u->fullName(),
                'dni'        => $u->dni   ?? '',
                'email'      => $u->email ?? '',
                'role'       => $u->activeRoleAssignation?->role?->name ?? 'student',
                'source'     => $u->source,
                'status'     => $u->deleted_at ? 'inactive' : 'active',
                'group'      => $u->ensoGroups->first()?->name,
                'risk'       => $u->studentMetric?->risk_level,
                'mood'       => $u->todayMood?->mood,
            ]),
            'pagination' => $this->paginationMeta($students),
            'filters'    => $request->only(['search']),
        ]);
    }
}
