<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoGroup;
use App\Models\EnsoRole;
use App\Models\EnsoRoleAdGroupAssignation;
use App\Models\EnsoSlug;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RolesController extends Controller
{
    public function index()
    {
        $systemGroups = EnsoGroup::system()
            ->with('roleAssignation')
            ->withCount('ensoUsers')
            ->get()
            ->keyBy(fn ($g) => $g->roleAssignation?->role_id);

        $adGroupsByRole = EnsoRoleAdGroupAssignation::all()->groupBy('role_id');

        $roles = EnsoRole::with('ensoSlugs')->latest()->get();
        $slugs = EnsoSlug::orderBy('slug')->get();

        return Inertia::render('Admin/Directory/Roles', [
            'roles' => $roles->map(function ($r) use ($systemGroups, $adGroupsByRole) {
                $sg         = $systemGroups[$r->id] ?? null;
                $adGroupIds = ($adGroupsByRole[$r->id] ?? collect())->pluck('ad_group_id');

                $adMemberCount = 0;
                if ($adGroupIds->isNotEmpty()) {
                    $q = DB::table('enso_user_ad_groups')->whereIn('ad_group_id', $adGroupIds);
                    if ($sg) {
                        $directIds = DB::table('enso_users_groups')->where('group_id', $sg->id)->pluck('user_id');
                        $q->whereNotIn('user_id', $directIds);
                    }
                    $adMemberCount = $q->distinct('user_id')->count('user_id');
                }

                $directCount = $sg?->enso_users_count ?? 0;

                return [
                    'id'           => (string) $r->id,
                    'name'         => $r->name,
                    'label'        => $r->description ?? $r->name,
                    'description'  => $r->description ?? '',
                    'isSystem'     => true,
                    'membersCount' => $directCount + $adMemberCount,
                    'slugs'        => $r->ensoSlugs->map(fn ($s) => [
                        'id'          => (string) $s->id,
                        'slug'        => $s->slug,
                        'description' => $s->description ?? '',
                    ]),
                    'systemGroup'  => $sg ? [
                        'id'                 => (string) $sg->id,
                        'name'               => $sg->name,
                        'directMembersCount' => $directCount,
                    ] : null,
                ];
            }),
            'availableSlugs' => $slugs->map(fn ($s) => [
                'id'          => (string) $s->id,
                'slug'        => $s->slug,
                'description' => $s->description ?? '',
            ]),
        ]);
    }

    /** Assign slugs to a role (replaces current set). */
    public function update(Request $request, string $id)
    {
        $data = $request->validate([
            'slugIds'   => 'sometimes|array',
            'slugIds.*' => 'exists:enso_slugs,id',
        ]);

        $role = EnsoRole::findOrFail($id);
        $role->ensoSlugs()->sync($data['slugIds'] ?? []);

        return back();
    }

    /** Create a new slug. */
    public function storeSlag(Request $request)
    {
        $data = $request->validate([
            'slug'        => 'required|string|max:100|unique:enso_slugs,slug',
            'description' => 'nullable|string|max:255',
        ]);

        EnsoSlug::create($data);

        return back();
    }

    /** Delete a slug (removes from all roles too, via pivot cascade). */
    public function destroySlug(string $id)
    {
        EnsoSlug::findOrFail($id)->delete();

        return back();
    }
}
