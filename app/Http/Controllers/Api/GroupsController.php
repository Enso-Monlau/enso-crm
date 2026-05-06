<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;

class GroupsController extends Controller
{
    public function show(string $id)
    {
        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;

        $group = EnsoGroup::with(['ensoUsers', 'teachers', 'adGroups', 'roleAssignation.role'])
            ->findOrFail($numericId);

        return response()->json([
            'id'         => "enso-{$group->id}",
            'name'       => $group->name,
            'stage'      => $group->stage ?? '',
            'year'       => $group->year  ?? '',
            'tutorIds'   => $group->teachers->pluck('id')->map(fn($id) => (string) $id)->values(),
            'tutors'     => $group->teachers->map(fn($u) => [
                'id'   => (string) $u->id,
                'name' => $u->fullName(),
            ]),
            'members'    => $group->ensoUsers->map(fn($u) => [
                'id'    => (string) $u->id,
                'name'  => $u->fullName(),
                'email' => $u->email ?? '',
            ]),
            'adGroupIds' => $group->adGroups->pluck('id')->map(fn($id) => (string) $id)->values(),
            'adGroups'   => $group->adGroups->map(fn($g) => [
                'id'   => (string) $g->id,
                'name' => $g->name,
            ]),
            'roleId'     => $group->roleAssignation ? (string) $group->roleAssignation->role_id : '',
            'roleName'   => $group->roleAssignation?->role?->name ?? '',
            'source'     => 'local',
        ]);
    }
}
