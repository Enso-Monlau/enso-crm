<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class GroupsController extends Controller
{
    public function show(string $id)
    {
        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;

        $group = EnsoGroup::with([
            'ensoUsers' => fn($q) => $q->withPivot('source'),
            'teachers.ensoGroups.roleAssignation.role',
            'adGroups',
            'roleAssignation.role',
        ])->findOrFail($numericId);

        $directMembers = $group->ensoUsers->filter(fn($u) => $u->pivot->source === 'direct');
        $adMembers     = $group->ensoUsers->filter(fn($u) => $u->pivot->source === 'ad');

        $mapUser = fn($u) => ['id' => (string) $u->id, 'name' => $u->fullName(), 'email' => $u->email ?? ''];

        return response()->json([
            'id'         => "enso-{$group->id}",
            'name'       => $group->name,
            'year'       => $group->year  ?? '',
            'teacherIds' => $group->teachers->pluck('id')->map(fn($id) => (string) $id)->values(),
            'teachers'   => $group->teachers->map(fn($u) => [
                'id'       => (string) $u->id,
                'name'     => $u->fullName(),
                'roleName' => $u->activeRole()?->name ?? null,
            ]),
            'members'    => $directMembers->map($mapUser)->values(),
            'adMembers'  => $adMembers->map($mapUser)->values(),
            'adGroupIds' => $group->adGroups->pluck('id')->map(fn($id) => (string) $id)->values(),
            'adGroups'   => $group->adGroups->map(fn($g) => [
                'id'   => (string) $g->id,
                'name' => $g->name,
            ]),
            'roleId'     => $group->roleAssignation ? (string) $group->roleAssignation->role_id : '',
            'roleName'   => $group->roleAssignation?->role?->name ?? '',
            'isSystem'   => (bool) $group->is_system,
            'type'       => $group->type ?? null,
            'source'     => 'local',
        ]);
    }

    public function collections(string $id)
    {
        if (Auth::user()?->activeRole()?->name === 'admin') {
            abort(403);
        }

        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;
        $group = EnsoGroup::findOrFail($numericId);

        $collections = $group->collections()
            ->select('enso_collections.id', 'enso_collections.name', 'enso_collections.due_date', 'enso_collections.created_at')
            ->withCount('games')
            ->latest('enso_collections.created_at')
            ->get()
            ->map(fn($c) => [
                'id'         => (string) $c->id,
                'name'       => $c->name,
                'dueDate'    => $c->due_date?->format('Y-m-d\TH:i'),
                'gamesCount' => $c->games_count,
            ]);

        return response()->json($collections);
    }

    public function updateCollections(Request $request, string $id)
    {
        if (Auth::user()?->activeRole()?->name === 'admin') {
            abort(403);
        }

        $numericId = str_starts_with($id, 'enso-') ? substr($id, 5) : $id;
        $group = EnsoGroup::findOrFail($numericId);

        $data = $request->validate([
            'collectionIds'   => 'array',
            'collectionIds.*' => 'exists:enso_collections,id',
        ]);

        $group->collections()->sync($data['collectionIds'] ?? []);

        return response()->json(['ok' => true]);
    }
}
