<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdGroup;
use App\Models\EnsoGroup;
use App\Models\EnsoRole;
use App\Models\EnsoRoleAdGroupAssignation;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RolesController extends Controller
{
    public function show(string $id)
    {
        $role = EnsoRole::with('ensoSlugs')->findOrFail($id);

        return response()->json([
            'id'      => (string) $role->id,
            'name'    => $role->name,
            'slugIds' => $role->ensoSlugs->pluck('id')->map(fn ($id) => (string) $id),
        ]);
    }

    public function members(string $id)
    {
        $role = EnsoRole::findOrFail($id);

        $systemGroup = EnsoGroup::system()
            ->whereHas('roleAssignation', fn ($q) => $q->where('role_id', $role->id))
            ->first();

        $directIds = $systemGroup
            ? DB::table('enso_users_groups')
                ->where('group_id', $systemGroup->id)
                ->pluck('user_id')
                ->toArray()
            : [];

        $adGroupIds = EnsoRoleAdGroupAssignation::where('role_id', $role->id)
            ->pluck('ad_group_id');

        $adUserIds = $adGroupIds->isNotEmpty()
            ? DB::table('enso_user_ad_groups')
                ->whereIn('ad_group_id', $adGroupIds)
                ->pluck('user_id')
                ->toArray()
            : [];

        $allIds = array_unique(array_merge($directIds, $adUserIds));

        $users = EnsoUser::whereIn('id', $allIds)
            ->orderBy('name')
            ->get()
            ->map(fn ($u) => [
                'id'             => (string) $u->id,
                'name'           => trim($u->name . ' ' . ($u->last_name_1 ?? '')),
                'email'          => $u->email ?? '',
                'isDirectMember' => in_array($u->id, $directIds),
                'isAdMember'     => in_array($u->id, $adUserIds),
            ]);

        return response()->json($users);
    }

    public function addMember(Request $request, string $id)
    {
        $data = $request->validate(['userId' => 'required|exists:enso_users,id']);

        $role = EnsoRole::findOrFail($id);

        $newGroup = EnsoGroup::system()
            ->whereHas('roleAssignation', fn ($q) => $q->where('role_id', $role->id))
            ->firstOrFail();

        // Exclusive: remove from all other system groups first
        $systemIds = EnsoGroup::system()->pluck('id');
        DB::table('enso_users_groups')
            ->where('user_id', $data['userId'])
            ->whereIn('group_id', $systemIds)
            ->delete();

        DB::table('enso_users_groups')->insert([
            'user_id'    => $data['userId'],
            'group_id'   => $newGroup->id,
            'source'     => 'direct',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['ok' => true]);
    }

    public function removeMember(string $id, string $userId)
    {
        $role = EnsoRole::findOrFail($id);

        $systemGroup = EnsoGroup::system()
            ->whereHas('roleAssignation', fn ($q) => $q->where('role_id', $role->id))
            ->firstOrFail();

        DB::table('enso_users_groups')
            ->where('user_id', $userId)
            ->where('group_id', $systemGroup->id)
            ->delete();

        return response()->json(['ok' => true]);
    }

    public function adGroups(string $id)
    {
        $role = EnsoRole::findOrFail($id);

        $assignations = EnsoRoleAdGroupAssignation::where('role_id', $role->id)
            ->with('adGroup')
            ->get();

        return response()->json(
            $assignations->map(fn ($a) => [
                'id'        => (string) $a->id,
                'adGroupId' => (string) $a->ad_group_id,
                'name'      => $a->adGroup?->name ?? '',
            ])
        );
    }

    public function addAdGroup(Request $request, string $id)
    {
        $data = $request->validate(['adGroupId' => 'required|exists:ad_groups,id']);

        $role = EnsoRole::findOrFail($id);

        EnsoRoleAdGroupAssignation::firstOrCreate([
            'role_id'     => $role->id,
            'ad_group_id' => $data['adGroupId'],
        ]);

        return response()->json(['ok' => true]);
    }

    public function removeAdGroup(string $id, string $adGroupId)
    {
        $role = EnsoRole::findOrFail($id);

        EnsoRoleAdGroupAssignation::where('role_id', $role->id)
            ->where('ad_group_id', $adGroupId)
            ->delete();

        return response()->json(['ok' => true]);
    }
}
