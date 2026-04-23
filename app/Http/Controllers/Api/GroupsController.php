<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdGroup;
use App\Models\EnsoGroup;
use Illuminate\Support\Facades\DB;

class GroupsController extends Controller
{
    public function show(string $id)
    {
        if (str_starts_with($id, 'ad-')) {
            return $this->showAdGroup(substr($id, 3));
        }

        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;
        return $this->showEnsoGroup($numericId);
    }

    private function showEnsoGroup(string $id)
    {
        $group = EnsoGroup::with(['ensoUsers', 'adGroups', 'teacher', 'roleAssignation.role'])->findOrFail($id);

        return response()->json([
            'id'        => "enso-{$group->id}",
            'name'      => $group->name,
            'tutorId'   => $group->teacher_id ? (string) $group->teacher_id : '',
            'tutorName' => $group->teacher?->fullName() ?? '',
            'members'   => $group->ensoUsers->map(fn($u) => [
                'id'    => (string) $u->id,
                'name'  => $u->fullName(),
                'email' => $u->email ?? '',
            ]),
            'roleId'    => $group->roleAssignation ? (string) $group->roleAssignation->role_id : '',
            'roleName'  => $group->roleAssignation?->role?->name ?? '',
            'source'    => 'local',
        ]);
    }

    private function showAdGroup(string $id)
    {
        $group = AdGroup::findOrFail($id);

        // Members desde enso_user_ad_groups — solo usuarios que han hecho login (DB_GAPS #2)
        $members = DB::table('enso_user_ad_groups')
            ->join('enso_users', 'enso_users.id', '=', 'enso_user_ad_groups.user_id')
            ->where('enso_user_ad_groups.ad_group_id', $id)
            ->whereNull('enso_users.deleted_at')
            ->select('enso_users.id', 'enso_users.name', 'enso_users.last_name_1', 'enso_users.email')
            ->get()
            ->map(fn($u) => [
                'id'    => (string) $u->id,
                'name'  => trim("{$u->name} {$u->last_name_1}"),
                'email' => $u->email ?? '',
            ]);

        return response()->json([
            'id'        => "ad-{$group->id}",
            'name'      => $group->name,
            'stage'     => '',
            'year'      => '',
            'tutorId'   => '',
            'tutorName' => '',
            'members'   => $members,
            'roleId'    => '',      // pendiente: enso_roles_ad_group_assignations (DB_GAPS #1)
            'roleName'  => '',
            'source'    => 'ad',
        ]);
    }
}
