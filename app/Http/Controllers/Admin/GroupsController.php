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
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($stage = $request->input('stage')) {
            $query->where('stage', $stage);
        }

        $groups = $query->orderBy('name')->paginate(10);

        return Inertia::render('Admin/Directory/Groups', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'tutorName'     => $g->teachers->map->fullName()->implode(', ') ?: null,
                'stage'         => $g->stage ?? null,
                'year'          => $g->year  ?? null,
                'studentsCount' => $g->enso_users_count,
                'roleName'      => $g->roleAssignation?->role?->name ?? null,
            ]),
            'pagination'      => [
                'currentPage' => $groups->currentPage(),
                'totalItems'  => $groups->total(),
                'pageSize'    => $groups->perPage(),
            ],
            'filters'         => $request->only(['search', 'stage']),
            'availableRoles'  => EnsoRole::orderBy('name')->get()->map(fn($r) => [
                'value' => (string) $r->id,
                'label' => $r->name,
            ]),
            'availableTutors' => $this->getTeachers(),
        ]);
    }

    public function create()
    {
        $studentRole = EnsoRole::where('name', 'student')->first();

        return Inertia::render('Admin/Directory/GroupsCreate', [
            'availableRoles'  => EnsoRole::orderBy('name')->get()->map(fn($r) => [
                'value' => (string) $r->id,
                'label' => $r->name,
            ]),
            'availableTutors' => $this->getTeachers(),
            'defaultRoleId'   => $studentRole ? (string) $studentRole->id : null,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'        => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'stage'       => 'nullable|in:eso,fp,brand',
            'year'        => 'nullable|string|max:20',
            'tutorIds'    => 'nullable|array',
            'tutorIds.*'  => 'exists:enso_users,id',
            'roleId'      => 'nullable|exists:enso_roles,id',
        ]);

        DB::transaction(function () use ($data) {
            $group = EnsoGroup::create([
                'name'        => $data['name'],
                'description' => $data['description'] ?? null,
                'stage'       => $data['stage']       ?? null,
                'year'        => $data['year']         ?? null,
            ]);

            if (!empty($data['tutorIds'])) {
                $group->teachers()->sync($data['tutorIds']);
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
            'stage'        => 'sometimes|nullable|in:eso,fp,brand',
            'year'         => 'sometimes|nullable|string|max:20',
            'tutorIds'       => 'sometimes|nullable|array',
            'tutorIds.*'     => 'exists:enso_users,id',
            'adGroupIds'     => 'sometimes|nullable|array',
            'adGroupIds.*'   => 'exists:ad_groups,id',
            'roleId'         => 'sometimes|nullable|exists:enso_roles,id',
            'members'         => 'sometimes|array',
            'members.*.id'    => 'exists:enso_users,id',
            'collectionIds'   => 'sometimes|nullable|array',
            'collectionIds.*' => 'exists:enso_collections,id',
        ]);

        DB::transaction(function () use ($numericId, $data) {
            $group = EnsoGroup::findOrFail($numericId);

            $updates = array_filter([
                'name'  => $data['name']  ?? null,
                'stage' => $data['stage'] ?? null,
                'year'  => $data['year']  ?? null,
            ], fn($v) => $v !== null);

            if (!empty($updates)) {
                $group->update($updates);
            }

            if (\array_key_exists('tutorIds', $data)) {
                $group->teachers()->sync($data['tutorIds'] ?? []);
            }

            if (\array_key_exists('adGroupIds', $data)) {
                $group->adGroups()->sync($data['adGroupIds'] ?? []);
            }

            if (isset($data['roleId'])) {
                EnsoRoleGroupAssignation::updateOrCreate(
                    ['enso_group_id' => $numericId],
                    ['role_id'       => $data['roleId']]
                );
            }

            if (\array_key_exists('collectionIds', $data)) {
                $group->collections()->sync($data['collectionIds'] ?? []);
            }

            if (isset($data['members'])) {
                $memberIds = collect($data['members'])->pluck('id');
                DB::table('enso_users_groups')->where('group_id', $numericId)->delete();
                foreach ($memberIds as $uid) {
                    DB::table('enso_users_groups')->insert([
                        'user_id'    => $uid,
                        'group_id'   => $numericId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        return back();
    }

    public function destroy(string $id)
    {
        EnsoGroup::findOrFail($this->numericId($id))->delete();
        return redirect('/admin/groups');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────────

    private function numericId(string $id): string
    {
        return str_starts_with($id, 'enso-') ? substr($id, 5) : $id;
    }

    private function getTeachers(): array
    {
        return EnsoUser::whereHas('ensoRoleAssignations.role', fn($q) => $q->whereIn('name', ['teacher', 'sop']))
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
