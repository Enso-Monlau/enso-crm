<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class GroupsController extends Controller
{
    public function index(Request $request)
    {
        // Solo los grupos donde el usuario SOP figura como teacher
        $myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id');

        $query = EnsoGroup::withCount('ensoUsers')
            ->with('teachers')
            ->whereIn('id', $myGroupIds)
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        $groups = $query->orderBy('name')->paginate(20);

        return Inertia::render('Sop/Cases/Groups', [
            'groups'     => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'tutorName'     => $g->teachers->map->fullName()->implode(', ') ?: null,
                'stage'         => $g->stage ?? null,
                'year'          => $g->year  ?? null,
                'studentsCount' => $g->enso_users_count,
            ]),
            'pagination' => [
                'currentPage' => $groups->currentPage(),
                'totalItems'  => $groups->total(),
                'pageSize'    => $groups->perPage(),
            ],
            'filters'        => $request->only(['search', 'stage']),
            'availableRoles' => [],
            'availableTutors' => [],
        ]);
    }
}
