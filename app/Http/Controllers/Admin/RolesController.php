<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;
use App\Models\EnsoSlug;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RolesController extends Controller
{
    public function index()
    {
        $roles = EnsoRole::withCount('ensoUsers')->with('ensoSlugs')->latest()->get();
        $slugs = EnsoSlug::orderBy('slug')->get();

        return Inertia::render('Admin/Directory/Roles', [
            'roles' => $roles->map(fn($r) => [
                'id'          => (string) $r->id,
                'name'        => $r->name,
                'label'       => $r->description ?? $r->name,
                'description' => $r->description ?? '',
                'usersCount'  => $r->enso_users_count,
                'isSystem'    => true,
                'slugs'       => $r->ensoSlugs->map(fn($s) => [
                    'id'   => (string) $s->id,
                    'slug' => $s->slug,
                ]),
            ]),
            'availableSlugs' => $slugs->map(fn($s) => [
                'id'   => (string) $s->id,
                'slug' => $s->slug,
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
