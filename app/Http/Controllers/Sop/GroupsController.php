<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class GroupsController extends Controller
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

        $climate = $this->climateByGroup($groups->pluck('id'));

        return Inertia::render('Sop/Cases/Groups', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'tutorName'     => $g->teachers->map->fullName()->implode(', ') ?: null,
                'stage'         => $g->stage ?? null,
                'year'          => $g->year  ?? null,
                'studentsCount' => $g->enso_users_count,
                'climate'       => $climate[$g->id] ?? null,
            ]),
            'pagination'      => [
                'currentPage' => $groups->currentPage(),
                'totalItems'  => $groups->total(),
                'pageSize'    => $groups->perPage(),
            ],
            'filters'         => $request->only(['search', 'stage']),
            'availableRoles'  => [],
            'availableTutors' => [],
        ]);
    }

    /**
     * Calcula el clima de cada grupo a partir de los moods registrados hoy.
     * >= 50% de alumnos con mood 'good' o 'great' → 'sunny', si no → 'cloudy'.
     * Devuelve null si ningún alumno del grupo ha registrado mood hoy.
     */
    private function climateByGroup(\Illuminate\Support\Collection $groupIds): array
    {
        if ($groupIds->isEmpty()) return [];

        $total = DB::table('enso_student_moods')
            ->join('enso_users_groups', 'enso_student_moods.student_id', '=', 'enso_users_groups.user_id')
            ->whereIn('enso_users_groups.group_id', $groupIds)
            ->whereDate('enso_student_moods.date', today())
            ->groupBy('enso_users_groups.group_id')
            ->select('enso_users_groups.group_id', DB::raw('COUNT(*) as cnt'))
            ->pluck('cnt', 'group_id');

        $positive = DB::table('enso_student_moods')
            ->join('enso_users_groups', 'enso_student_moods.student_id', '=', 'enso_users_groups.user_id')
            ->whereIn('enso_users_groups.group_id', $groupIds)
            ->whereDate('enso_student_moods.date', today())
            ->whereIn('enso_student_moods.mood', ['good', 'great'])
            ->groupBy('enso_users_groups.group_id')
            ->select('enso_users_groups.group_id', DB::raw('COUNT(*) as cnt'))
            ->pluck('cnt', 'group_id');

        $result = [];
        foreach ($groupIds as $id) {
            $t = $total[$id] ?? 0;
            $p = $positive[$id] ?? 0;
            $result[$id] = $t > 0 ? ($p / $t >= 0.5 ? 'sunny' : 'cloudy') : null;
        }

        return $result;
    }
}
