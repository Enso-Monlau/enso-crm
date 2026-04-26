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
            'collections' => EnsoCollection::all(), //coger aquellas cuyo no esten eliminadas por softedeletes
            'filters'     => $request->only(['search']),
        ]);
    }

    public function edit($id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id); //más adelante añadir tags

        return Inertia::render('Admin/Library/CollectionForm', [
            'collection'     => $collection,
            'availableGames' => EnsoGame::all(), //modificar por todos los juegos menos los que ya han sido añadidos
        ]);
    }

    public function update(){
        //
    }
}
