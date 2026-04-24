<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CollectionsController extends Controller
{
    public function index(Request $request){
        return Inertia::render('Admin/Library/Collections', [
            'collections' => EnsoCollection::withCount('games')->get(),
            'filters'     => $request->only(['search']),
        ]);
    }

    public function edit($id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id);

        return Inertia::render('Admin/Library/CollectionForm', [
            'collection'     => $collection,
            'availableGames' => EnsoGame::all(),
        ]);
    }
}
