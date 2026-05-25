<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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

        if ($climates = $request->input('climates')) {
            $climateList = array_filter(explode(',', $climates));
            $matchingIds = $this->groupIdsByClimate($climateList);
            $query->whereIn('id', $matchingIds ?: [0]);
        }

        $groups = $query->orderBy('name')->paginate(10);

        $groupIds = collect($groups->pluck('id'));
        $climate  = $this->climateByGroup($groupIds);
        $risk     = $this->riskByGroup($groupIds);

        return Inertia::render('Teacher/MyClass/MyClasses', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'teacherName'   => $g->teachers->map->fullName()->implode(', ') ?: null,
                'year'          => null,
                'studentsCount' => $g->enso_users_count,
                'climate'       => $climate[$g->id] ?? null,
                'risk'          => $risk[$g->id] ?? ['low' => 0, 'medium' => 0, 'high' => 0],
            ]),
            'pagination' => $this->paginationMeta($groups),
            'filters'    => $request->only(['search', 'climates']),
        ]);
    }

    public function update(Request $request, string $id): \Illuminate\Http\RedirectResponse
    {
        $myGroupIds = $this->myManagedGroupIds()->map(fn ($v) => (int) $v)->toArray();

        if (!in_array((int) $id, $myGroupIds)) {
            abort(403, 'No tienes permiso para editar este grupo.');
        }

        $data = $request->validate([
            'members'      => 'sometimes|array',
            'members.*.id' => 'exists:enso_users,id',
        ]);

        if (isset($data['members'])) {
            $memberIds = collect($data['members'])->pluck('id')->toArray();

            // Only replace direct members — AD-sourced memberships are managed by SSO
            DB::table('enso_users_groups')
                ->where('group_id', $id)
                ->where('source', 'direct')
                ->delete();

            foreach ($memberIds as $uid) {
                DB::table('enso_users_groups')->updateOrInsert(
                    ['user_id' => $uid, 'group_id' => $id],
                    ['source' => 'direct', 'created_at' => now(), 'updated_at' => now()]
                );
            }
        }

        return back();
    }

    private function groupIdsByClimate(array $climates): array
    {
        $total = DB::table('enso_student_moods')
            ->join('enso_users_groups', 'enso_student_moods.student_id', '=', 'enso_users_groups.user_id')
            ->whereDate('enso_student_moods.date', today())
            ->groupBy('enso_users_groups.group_id')
            ->select('enso_users_groups.group_id', DB::raw('COUNT(*) as cnt'))
            ->pluck('cnt', 'group_id');

        $positive = DB::table('enso_student_moods')
            ->join('enso_users_groups', 'enso_student_moods.student_id', '=', 'enso_users_groups.user_id')
            ->whereDate('enso_student_moods.date', today())
            ->whereIn('enso_student_moods.mood', ['good', 'great'])
            ->groupBy('enso_users_groups.group_id')
            ->select('enso_users_groups.group_id', DB::raw('COUNT(*) as cnt'))
            ->pluck('cnt', 'group_id');

        $ids = [];
        foreach ($total as $groupId => $t) {
            $p = $positive[$groupId] ?? 0;
            $groupClimate = $t > 0 ? ($p / $t >= 0.5 ? 'sunny' : 'cloudy') : null;
            if ($groupClimate !== null && \in_array($groupClimate, $climates)) {
                $ids[] = $groupId;
            }
        }
        return $ids;
    }

    private function riskByGroup(\Illuminate\Support\Collection $groupIds): array
    {
        if ($groupIds->isEmpty()) return [];

        $rows = DB::table('enso_student_metrics')
            ->join('enso_users_groups', 'enso_student_metrics.student_id', '=', 'enso_users_groups.user_id')
            ->whereIn('enso_users_groups.group_id', $groupIds)
            ->whereNotNull('enso_student_metrics.risk_level')
            ->groupBy('enso_users_groups.group_id', 'enso_student_metrics.risk_level')
            ->select('enso_users_groups.group_id', 'enso_student_metrics.risk_level', DB::raw('COUNT(*) as cnt'))
            ->get();

        $result = [];
        foreach ($groupIds as $id) {
            $result[$id] = ['low' => 0, 'medium' => 0, 'high' => 0];
        }
        foreach ($rows as $row) {
            if (\array_key_exists($row->risk_level, $result[$row->group_id])) {
                $result[$row->group_id][$row->risk_level] = (int) $row->cnt;
            }
        }

        return $result;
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
