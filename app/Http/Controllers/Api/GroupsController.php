<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;

class GroupsController extends Controller
{
    public function show(string $id)
    {
        // Normalizar: acepta "enso-42" o "42" directamente
        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;

        $group = EnsoGroup::with(['ensoUsers', 'teacher', 'roleAssignation.role'])
            ->findOrFail($numericId);

        return response()->json([
            'id'        => "enso-{$group->id}",
            'name'      => $group->name,
            'stage'     => $group->stage    ?? '',
            'year'      => $group->year     ?? '',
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
}
