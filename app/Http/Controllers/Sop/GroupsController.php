<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class GroupsController extends Controller
{
    public function index(Request $request)
    {
        $myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id')->toArray();

        $query = EnsoGroup::withCount('ensoUsers')
            ->with(['teachers', 'roleAssignation.role'])
            ->where('is_system', false)
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($request->input('mine') === '1') {
            $query->whereIn('id', $myGroupIds);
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

        return Inertia::render('Sop/Cases/Groups', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'teacherName'   => $g->teachers->map->fullName()->implode(', ') ?: null,
                'year'          => $g->year  ?? null,
                'studentsCount' => $g->enso_users_count,
                'isMine'        => in_array($g->id, $myGroupIds),
                'isSystem'      => false,
                'type'          => $g->type ?? null,
                'climate'       => $climate[$g->id] ?? null,
                'risk'          => $risk[$g->id] ?? ['low' => 0, 'medium' => 0, 'high' => 0],
            ]),
            'pagination'      => [
                'currentPage' => $groups->currentPage(),
                'totalItems'  => $groups->total(),
                'pageSize'    => $groups->perPage(),
            ],
            'filters'           => $request->only(['search', 'mine', 'climates']),
            'availableRoles'    => [],
            'availableTeachers' => $this->getTeachers(),
        ]);
    }

    public function create()
    {
        return Inertia::render('Sop/Cases/GroupsCreate', [
            'availableRoles'    => [],
            'availableTeachers' => $this->getTeachers(),
            'defaultRoleId'     => null,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'         => 'required|string|max:100',
            'description'  => 'nullable|string|max:255',
            'type'         => 'nullable|in:class,intervention,cohort,other',
            'teacherIds'   => 'nullable|array',
            'teacherIds.*' => 'exists:enso_users,id',
        ]);

        DB::transaction(function () use ($data) {
            $group = EnsoGroup::create([
                'name'        => $data['name'],
                'description' => $data['description'] ?? null,
                'type'        => $data['type'] ?? 'intervention',
            ]);

            // Always include the creator as responsable so the group appears in their "mine" filter
            $teacherIds = array_unique(array_merge(
                array_map('strval', $data['teacherIds'] ?? []),
                [(string) Auth::id()]
            ));
            $group->teachers()->sync($teacherIds);
        });

        return redirect('/sop/cases/groups');
    }

    public function update(Request $request, string $id)
    {
        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;

        $data = $request->validate([
            'name'            => 'sometimes|string|max:100',
            'type'            => 'sometimes|nullable|in:class,intervention,cohort,other',
            'teacherIds'      => 'sometimes|nullable|array',
            'teacherIds.*'    => 'exists:enso_users,id',
            'adGroupIds'      => 'sometimes|nullable|array',
            'adGroupIds.*'    => 'exists:ad_groups,id',
            'members'         => 'sometimes|array',
            'members.*.id'    => 'exists:enso_users,id',
            'collectionIds'   => 'sometimes|nullable|array',
            'collectionIds.*' => 'exists:enso_collections,id',
        ]);

        DB::transaction(function () use ($numericId, $data) {
            $group = EnsoGroup::findOrFail($numericId);

            $updates = array_filter([
                'name' => $data['name'] ?? null,
                'type' => $data['type'] ?? null,
            ], fn($v) => $v !== null);

            if (!empty($updates)) {
                $group->update($updates);
            }

            if (array_key_exists('teacherIds', $data)) {
                $group->teachers()->sync($data['teacherIds'] ?? []);
            }

            if (array_key_exists('adGroupIds', $data)) {
                $group->adGroups()->sync($data['adGroupIds'] ?? []);
            }

            if (array_key_exists('collectionIds', $data)) {
                $group->collections()->sync($data['collectionIds'] ?? []);
            }

            if (isset($data['members'])) {
                $memberIds = collect($data['members'])->pluck('id')->toArray();
                DB::table('enso_users_groups')
                    ->where('group_id', $numericId)
                    ->where('source', 'direct')
                    ->delete();
                foreach ($memberIds as $uid) {
                    DB::table('enso_users_groups')->updateOrInsert(
                        ['user_id' => $uid, 'group_id' => $numericId],
                        ['source' => 'direct', 'created_at' => now(), 'updated_at' => now()]
                    );
                }
            }
        });

        return back();
    }

    public function destroy(string $id)
    {
        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;
        EnsoGroup::findOrFail($numericId)->delete();
        return back();
    }

    private function getTeachers(): array
    {
        return EnsoUser::whereHas('ensoGroups.roleAssignation.role', fn($q) => $q->whereIn('name', ['teacher', 'sop']))
            ->whereNull('deleted_at')
            ->orderBy('name')
            ->get()
            ->map(fn($u) => [
                'value' => (string) $u->id,
                'label' => $u->fullName(),
            ])
            ->toArray();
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
