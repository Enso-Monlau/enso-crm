<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use App\Models\EnsoRole;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ClassesController extends Controller
{
    public function index(Request $request)
    {
        // Solo los grupos donde el teacher está asignado
        $myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id');

        $query = EnsoGroup::withCount('ensoUsers')
            ->with('teachers')
            ->whereIn('id', $myGroupIds)
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        $groups = $query->orderBy('name')->get();

        return Inertia::render('Teacher/MyClass/MyClasses', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'tutorName'     => $g->teachers->map->fullName()->implode(', ') ?: null,
                'stage'         => $g->stage ?? null,
                'year'          => $g->year  ?? null,
                'studentsCount' => $g->enso_users_count,
            ]),
            'filters'         => $request->only(['search']),
            'availableRoles'  => [],
            'availableTutors' => [],
        ]);
    }
}
