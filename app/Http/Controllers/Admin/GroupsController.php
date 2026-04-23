<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdGroup;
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
        $search = $request->search;

        // Grupos Enso (manuales, editables)
        $ensoQuery = EnsoGroup::withCount('ensoUsers')->with('teacher')->whereNull('deleted_at');
        if ($search) {
            $ensoQuery->where('name', 'ilike', "%{$search}%");
        }
        $ensoGroups = $ensoQuery->orderBy('name')->get()->map(fn($g) => [
            'id'            => "enso-{$g->id}",
            'name'          => $g->name,
            'source'        => 'local',
            'tutorId'       => $g->teacher_id ? (string) $g->teacher_id : null,
            'tutorName'     => $g->teacher?->fullName(),
            'occupancy'     => null,
            'studentsCount' => $g->enso_users_count,
        ]);

        // Grupos de AD (solo lectura, sincronizados desde Azure)
        $adQuery = AdGroup::query();
        if ($search) {
            $adQuery->where('name', 'ilike', "%{$search}%");
        }
        $adGroups = $adQuery->orderBy('name')->get()->map(fn($g) => [
            'id'            => "ad-{$g->id}",
            'name'          => $g->name,
            'source'        => 'ad',
            'tutor'         => null,
            'stage'         => null,
            'year'          => null,
            'occupancy'     => null,
            'studentsCount' => 0,  // pendiente: requiere enso_user_ad_groups (DB_GAPS #2)
        ]);

        $groups = $ensoGroups->concat($adGroups)->sortBy('name')->values();

        return Inertia::render('Admin/Directory/Groups', [
            'groups'          => $groups,
            'pagination'      => [
                'currentPage' => 1,
                'totalItems'  => $groups->count(),
                'pageSize'    => $groups->count(),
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
            'teacher_id'  => $data['tutorId'] ?? null,
        ]);

        return redirect('/admin/groups')->with('success', 'Grupo creado correctamente.');
    }

    public function update(Request $request, string $id)
    {
        [$prefix, $numericId] = $this->parseGroupId($id);

        if ($prefix === 'ad') {
            abort(422, 'Los grupos de AD son de solo lectura.');
        }

        $data = $request->validate([
            'name'         => 'sometimes|string|max:100',
            'tutorId'      => 'sometimes|nullable|exists:enso_users,id',
            'roleId'       => 'sometimes|nullable|exists:enso_roles,id',
            'members'      => 'sometimes|array',
            'members.*.id' => 'exists:enso_users,id',
        ]);

        DB::transaction(function () use ($numericId, $data) {
            $group = EnsoGroup::findOrFail($numericId);

            $updates = array_filter([
                'name'       => $data['name']    ?? null,
                'teacher_id' => array_key_exists('tutorId', $data) ? ($data['tutorId'] ?? null) : null,
            ], fn($v) => $v !== null);

            if (!empty($updates)) {
                $group->update($updates);
            }

            if (array_key_exists('tutorId', $data) && $data['tutorId'] === null) {
                $group->update(['teacher_id' => null]);
            }

            if (isset($data['roleId'])) {
                EnsoRoleGroupAssignation::updateOrCreate(
                    ['enso_group_id' => $numericId],
                    ['role_id' => $data['roleId']]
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
        [$prefix, $numericId] = $this->parseGroupId($id);

        if ($prefix === 'ad') {
            abort(422, 'Los grupos de AD no se pueden eliminar desde ensō.');
        }

        EnsoGroup::findOrFail($numericId)->delete();

        return redirect('/admin/groups');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────────

    /** Splits "enso-42" or "ad-7" into ['enso', '42'] / ['ad', '7']. */
    private function parseGroupId(string $id): array
    {
        if (str_starts_with($id, 'enso-')) {
            return ['enso', substr($id, 5)];
        }
        if (str_starts_with($id, 'ad-')) {
            return ['ad', substr($id, 3)];
        }
        return ['enso', $id];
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
