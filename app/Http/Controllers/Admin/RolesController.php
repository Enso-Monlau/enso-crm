<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;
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
                'isSystem'    => true,
                'slugs'       => $r->ensoSlugs->map(fn($s) => [
                    'id'   => (string) $s->id,
                    'slug' => $s->slug,
                ]),
            ]),
        ]);
    }
}
