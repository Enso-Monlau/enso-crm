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
            ->with('teacher')
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($stage = $request->input('stage')) {
            $query->where('stage', $stage);
        }

        $groups = $query->orderBy('name')->paginate(20);

        return Inertia::render('Admin/Directory/Groups', [
            'groups'          => $groups->map(fn($g) => [
                'id'            => "enso-{$g->id}",
                'name'          => $g->name,
                'source'        => 'local',
                'tutorName'     => $g->teacher?->fullName(),
                'stage'         => $g->stage   ?? null,
                'year'          => $g->year     ?? null,
                'studentsCount' => $g->enso_users_count,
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
        return Inertia::render('Admin/Directory/GroupsCreate', [
            'availableRoles'  => EnsoRole::orderBy('name')->get()->map(fn($r) => [
                'value' => (string) $r->id,
                'label' => $r->name,
            ]),
            'availableTutors' => $this->getTeachers(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'        => 'required|string|max:100',
            'description' => 'nullable|string|max:255',
            'stage'       => 'nullable|in:eso,fp,brand',
            'year'        => 'nullable|string|max:20',
            'tutorId'     => 'nullable|exists:enso_users,id',
            'roleId'      => 'nullable|exists:enso_roles,id',
        ]);

        EnsoGroup::create([
            'name'        => $data['name'],
            'description' => $data['description'] ?? null,
            'stage'       => $data['stage']       ?? null,
            'year'        => $data['year']         ?? null,
            'teacher_id'  => $data['tutorId']      ?? null,
        ]);

        return redirect('/admin/groups')->with('success', 'Grupo creado correctamente.');
    }

    public function update(Request $request, string $id)
    {
        $numericId = $this->numericId($id);

        $data = $request->validate([
            'name'         => 'sometimes|string|max:100',
            'stage'        => 'sometimes|nullable|in:eso,fp,brand',
            'year'         => 'sometimes|nullable|string|max:20',
            'tutorId'      => 'sometimes|nullable|exists:enso_users,id',
            'roleId'       => 'sometimes|nullable|exists:enso_roles,id',
            'members'      => 'sometimes|array',
            'members.*.id' => 'exists:enso_users,id',
        ]);

        DB::transaction(function () use ($numericId, $data) {
            $group = EnsoGroup::findOrFail($numericId);

            $group->update(array_filter([
                'name'       => $data['name']    ?? null,
                'stage'      => $data['stage']   ?? null,
                'year'       => $data['year']    ?? null,
                'teacher_id' => \array_key_exists('tutorId', $data) ? ($data['tutorId'] ?? null) : null,
            ], fn($v) => $v !== null));

            // Permitir poner teacher_id a null explícitamente
            if (\array_key_exists('tutorId', $data) && $data['tutorId'] === null) {
                $group->update(['teacher_id' => null]);
            }

            if (isset($data['roleId'])) {
                EnsoRoleGroupAssignation::updateOrCreate(
                    ['enso_group_id' => $numericId],
                    ['role_id'       => $data['roleId']]
                );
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
