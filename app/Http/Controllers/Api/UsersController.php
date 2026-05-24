<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use App\Services\ActivationService;
use Carbon\Carbon;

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

        $roleSlug  = $user->activeRoleAssignation?->role?->name ?? '';
        $isLocal   = $user->source === 'local';
        $isStudent = $roleSlug === 'student';
        $isTutor   = $roleSlug === 'family';

        // Estado real del usuario (incluye pending)
        $status = $user->trashed() ? 'inactive' : $user->status;

        return response()->json([
            'id'       => (string) $user->id,
            'name'     => $user->fullName(),
            'email'    => $user->email ?? '',
            'source'   => $user->source ?? 'local',
            'status'   => $status,
            'roleId'   => $roleSlug,
            'roleSlug' => $roleSlug,
            'dni'      => $isLocal ? ($user->dni ?? '') : null,
            'location' => $isLocal ? ($user->location ?? '') : null,
            // Para mostrar en el panel cuando la invitación expira
            'invitationExpiresAt' => $user->activation_token
                ? Carbon::parse($user->activation_expires_at)->isoFormat('D MMM [a las] HH:mm')
                : null,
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

    public function resendInvitation(string $id)
    {
        $user = EnsoUser::findOrFail($id);

        if ($user->source !== 'local') {
            return response()->json(['message' => 'Este usuario no usa invitación local.'], 422);
        }

        if ($user->status !== 'pending') {
            return response()->json(['message' => 'El usuario ya ha activado su cuenta.'], 422);
        }

        app(ActivationService::class)->createActivationFlow($user);

        return response()->json(['message' => 'Invitación reenviada correctamente.']);
    }
}
