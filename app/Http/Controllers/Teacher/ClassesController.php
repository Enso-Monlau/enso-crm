<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ClassesController extends Controller
{
    public function index(Request $request)
    {
        $myGroupIds = $this->myManagedGroupIds();

        $query = EnsoGroup::withCount('ensoUsers')
            ->with('teachers')
            ->whereIn('id', $myGroupIds)
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        $groups = $query->orderBy('name')->paginate(10);

        return Inertia::render('Teacher/MyClass/MyClasses', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'tutorName'     => $g->teachers->map->fullName()->implode(', ') ?: null,
                'stage'         => null,
                'year'          => null,
                'studentsCount' => $g->enso_users_count,
            ]),
            'pagination'      => $this->paginationMeta($groups),
            'filters'         => $request->only(['search']),
            'availableRoles'  => [],
            'availableTutors' => [],
        ]);
    }
}
