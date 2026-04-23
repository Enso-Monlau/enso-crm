<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;

class UsersController extends Controller
{
    public function show(string $id)
    {
        /** @var EnsoUser $user */
        $user = EnsoUser::with([
            'activeRoleAssignation.role',
            'ensoGroups',
            'managedGroups',
            'tutors',
            'students',
        ])->findOrFail($id);

        $roleSlug = $user->activeRoleAssignation?->role?->name ?? '';
        $isLocal  = $user->source === 'local';
        $isStudent = $roleSlug === 'student';
        $isTutor   = $roleSlug === 'tutor';

        return response()->json([
            'id'       => (string) $user->id,
            'name'     => $user->fullName(),
            'email'    => $user->email ?? '',
            'source'   => $user->source ?? 'local',
            'status'   => $user->deleted_at ? 'inactive' : 'active',
            'roleId'   => $roleSlug,
            'roleSlug' => $roleSlug,
            'dni'      => $isLocal ? ($user->dni ?? '') : null,
            'location' => $isLocal ? ($user->location ?? '') : null,
            'groups'        => $user->ensoGroups->map(fn ($g) => [
                'id'   => (string) $g->id,
                'name' => $g->name,
            ]),
            'managedGroups' => $user->managedGroups->map(fn ($g) => [
                'id'   => (string) $g->id,
                'name' => $g->name,
            ]),
            'tutors'   => $isStudent
                ? $user->tutors->map(fn ($t) => [
                    'id'             => (string) $t->id,
                    'name'           => $t->fullName(),
                    'email'          => $t->email ?? '',
                    'relationTypeId' => (string) $t->pivot->relationship_type_id,
                ])
                : [],
            'students' => $isTutor
                ? $user->students->map(fn ($s) => [
                    'id'             => (string) $s->id,
                    'name'           => $s->fullName(),
                    'email'          => $s->email ?? '',
                    'relationTypeId' => (string) $s->pivot->relationship_type_id,
                ])
                : [],
        ]);
    }
}
