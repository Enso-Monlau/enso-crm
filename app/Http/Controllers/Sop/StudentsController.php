<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Inertia\Inertia;

class StudentsController extends Controller
{
    public function index(Request $request)
    {
        $myGroupIds = $this->myManagedGroupIds();

        $query = EnsoUser::query()
            ->with([
                'activeRoleAssignation.role',
                'ensoGroups',
                'ensoSopTracking' => fn($q) => $q->latest('tracking_date')->limit(1),
                'todayMood',
                'studentMetric',
            ])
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

        if ($groupId = $request->input('group')) {
            $query->whereHas('ensoGroups', fn($q) => $q->where('enso_groups.id', $groupId));
        }

        if ($risk = $request->input('risk')) {
            $query->whereHas('studentMetric', fn($q) => $q->where('risk_level', $risk));
        }

        $students = $query->orderByRaw("COALESCE(name,'') ASC")->paginate(10);

        $availableGroups = EnsoGroup::whereIn('id', $myGroupIds)
            ->orderBy('name')
            ->get()
            ->map(fn($g) => ['value' => (string) $g->id, 'label' => $g->name]);

        return Inertia::render('Sop/Cases/Students', [
            'students'       => $students->map(fn($u) => [
                'id'          => (string) $u->id,
                'name'        => $u->fullName(),
                'dni'         => $u->dni   ?? '',
                'email'       => $u->email ?? '',
                'role'        => $u->activeRoleAssignation?->role?->name ?? 'student',
                'source'      => $u->source,
                'status'      => $u->deleted_at ? 'inactive' : 'active',
                'group'       => $u->ensoGroups->first()?->name,
                'risk'        => $u->studentMetric?->risk_level,
                'mood'        => $u->todayMood?->mood,
                'lastFollowUp'=> $u->ensoSopTracking->first()?->tracking_date?->toDateString(),
            ]),
            'pagination'     => $this->paginationMeta($students),
            'filters'        => $request->only(['search', 'group', 'risk']),
            'availableGroups'=> $availableGroups,
        ]);
    }
}
