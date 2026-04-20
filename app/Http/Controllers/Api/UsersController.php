<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;

class UsersController extends Controller
{
    public function show(string $id)
    {
        $user = EnsoUser::with(['activeRoleAssignation.role', 'ensoGroups'])->findOrFail($id);

        return response()->json([
            'id'     => (string) $user->id,
            'name'   => $user->fullName(),
            'email'  => $user->email ?? '',
            'source' => $user->source,
            'status' => $user->deleted_at ? 'inactive' : 'active',
            'roleId' => (string) ($user->activeRoleAssignation?->role_id ?? ''),
            'groups' => $user->ensoGroups->map(fn ($g) => ['id' => (string) $g->id, 'name' => $g->name]),
        ]);
    }
}
