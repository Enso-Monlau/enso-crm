<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoRole;

class RolesController extends Controller
{
    public function show(string $id)
    {
        $role = EnsoRole::with('ensoSlugs')->findOrFail($id);

        return response()->json([
            'id'      => (string) $role->id,
            'name'    => $role->name,
            'slugIds' => $role->ensoSlugs->pluck('id')->map(fn($id) => (string) $id),
        ]);
    }
}
