<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RolesController extends Controller
{
    public function index()
    {
        $roles = EnsoRole::withCount('ensoUsers')->with('ensoSlugs')->get();

        return Inertia::render('Admin/Directory/Roles', [
            'roles' => $roles->map(fn($r) => [
                'id'          => (string) $r->id,
                'name'        => $r->name,
                'description' => $r->description ?? '',
                'usersCount'  => $r->enso_users_count,
                'isSystem'    => true,  // los 5 roles son inmutables
                'slugs'       => $r->ensoSlugs->map(fn($s) => [
                    'id'   => (string) $s->id,
                    'slug' => $s->slug,
                ]),
            ]),
        ]);
    }

    public function update(Request $request, string $id)
    {
        $data = $request->validate([
            'slugIds'   => 'sometimes|array',
            'slugIds.*' => 'exists:enso_slugs,id',
        ]);

        $role = EnsoRole::findOrFail($id);

        DB::transaction(function () use ($role, $data) {
            if (isset($data['slugIds'])) {
                DB::table('enso_slugs_roles')->where('role_id', $role->id)->delete();
                foreach ($data['slugIds'] as $slugId) {
                    DB::table('enso_slugs_roles')->insert([
                        'role_id'    => $role->id,
                        'slug_id'    => $slugId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        });

        return back();
    }
}
