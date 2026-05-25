<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use App\Models\EnsoRole;
use App\Models\EnsoRoleGroupAssignation;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class GroupsController extends Controller
{
    public function index(Request $request)
    {
        $query = EnsoGroup::withCount('ensoUsers')
            ->with(['teachers', 'roleAssignation.role'])
            ->where('is_system', false)
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        $groups = $query->orderBy('name')->paginate(10);

        return Inertia::render('Admin/Directory/Groups', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'teacherName'   => $g->teachers->map->fullName()->implode(', ') ?: null,
                'year'          => $g->year  ?? null,
                'studentsCount' => $g->enso_users_count,
                'roleName'      => $g->roleAssignation?->role?->name ?? null,
                'isSystem'      => (bool) $g->is_system,
                'type'          => $g->type ?? null,
            ]),
            'pagination'      => [
                'currentPage' => $groups->currentPage(),
                'totalItems'  => $groups->total(),
                'pageSize'    => $groups->perPage(),
            ],
            'filters'         => $request->only(['search']),
            'availableRoles'  => EnsoRole::whereNotIn('name', ['sop', 'family'])->orderBy('name')->get()->map(fn($r) => [
                'value' => (string) $r->id,
                'label' => $r->name,
            ]),
            'availableTeachers' => $this->getTeachers(),
        ]);
    }

    public function create()
    {
        $studentRole = EnsoRole::where('name', 'student')->first();

        return Inertia::render('Admin/Directory/GroupsCreate', [
            'availableRoles'  => EnsoRole::whereNotIn('name', ['sop', 'family'])->orderBy('name')->get()->map(fn($r) => [
                'value' => (string) $r->id,
                'label' => $r->name,
            ]),
            'availableTeachers' => $this->getTeachers(),
            'defaultRoleId'   => $studentRole ? (string) $studentRole->id : null,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'        => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'year'        => 'nullable|string|max:20',
            'type'        => 'nullable|in:class,intervention,cohort,other',
            'teacherIds'    => 'nullable|array',
            'teacherIds.*'  => 'exists:enso_users,id',
            'roleId'      => 'nullable|exists:enso_roles,id',
        ]);

        DB::transaction(function () use ($data) {
            $group = EnsoGroup::create([
                'name'        => $data['name'],
                'description' => $data['description'] ?? null,
                'year'        => $data['year']         ?? null,
                'type'        => $data['type']         ?? null,
            ]);

            if (!empty($data['teacherIds'])) {
                $group->teachers()->sync($data['teacherIds']);
            }

            if (!empty($data['roleId'])) {
                EnsoRoleGroupAssignation::create([
                    'enso_group_id' => $group->id,
                    'role_id'       => $data['roleId'],
                ]);
            }
        });

        return redirect('/admin/groups')->with('success', 'Grupo creado correctamente.');
    }

    public function update(Request $request, string $id)
    {
        $numericId = $this->numericId($id);

        $data = $request->validate([
            'name'         => 'sometimes|string|max:100',
            'year'         => 'sometimes|nullable|string|max:20',
            'type'         => 'sometimes|nullable|in:class,intervention,cohort,other',
            'teacherIds'       => 'sometimes|nullable|array',
            'teacherIds.*'     => 'exists:enso_users,id',
            'adGroupIds'     => 'sometimes|nullable|array',
            'adGroupIds.*'   => 'exists:ad_groups,id',
            'roleId'         => 'sometimes|nullable|exists:enso_roles,id',
            'members'         => 'sometimes|array',
            'members.*.id'    => 'exists:enso_users,id',
        ]);

        DB::transaction(function () use ($numericId, $data) {
            $group = EnsoGroup::findOrFail($numericId);

            $updates = array_filter([
                'name' => $group->is_system ? null : ($data['name'] ?? null),
                'year' => $data['year'] ?? null,
                'type' => $data['type'] ?? null,
            ], fn($v) => $v !== null);

            if (!empty($updates)) {
                $group->update($updates);
            }

            if (\array_key_exists('teacherIds', $data)) {
                $group->teachers()->sync($data['teacherIds'] ?? []);
            }

            if (\array_key_exists('adGroupIds', $data)) {
                $group->adGroups()->sync($data['adGroupIds'] ?? []);

                // Retroactive sync: users already in those AD groups join this Enso group immediately,
                // without waiting for their next SSO login.
                $newAdGroupIds = $data['adGroupIds'] ?? [];
                if (!empty($newAdGroupIds)) {
                    $userIds = DB::table('enso_user_ad_groups')
                        ->whereIn('ad_group_id', $newAdGroupIds)
                        ->pluck('user_id')
                        ->unique()
                        ->toArray();

                    if (!empty($userIds)) {
                        foreach ($userIds as $uid) {
                            DB::table('enso_users_groups')->updateOrInsert(
                                ['user_id' => $uid, 'group_id' => $group->id],
                                ['source' => 'ad', 'created_at' => now(), 'updated_at' => now()]
                            );
                        }
                    }
                }
            }

            if (isset($data['roleId'])) {
                EnsoRoleGroupAssignation::updateOrCreate(
                    ['enso_group_id' => $numericId],
                    ['role_id'       => $data['roleId']]
                );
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
        $group = EnsoGroup::findOrFail($this->numericId($id));
        if ($group->is_system) {
            return redirect('/admin/groups')->withErrors(['error' => 'Los grupos de sistema no se pueden eliminar.']);
        }
        $group->delete();
        return redirect('/admin/groups');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────────

    private function numericId(string $id): string
    {
        return str_starts_with($id, 'enso-') ? substr($id, 5) : $id;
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
}
