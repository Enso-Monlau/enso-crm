<?php

namespace App\Http\Controllers;

use App\Models\EnsoCollection;
use App\Models\EnsoCollectionGame;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EnsoCollectionGameController extends Controller
{
    // Ver juegos de una colección
    public function index(EnsoCollection $ensoCollection): Response
    {
        $collectionGames = $ensoCollection->collectionGames()->with('game')->get();

        return Inertia::render('Enso/CollectionGames/Index', [
            'collection' => $ensoCollection,
            'collectionGames' => $collectionGames,
        ]);
    }

    // Añadir un juego a la colección con parámetros
    public function store(Request $request, EnsoCollection $ensoCollection)
    {
        $validated = $request->validate([
            'game_id' => 'required|exists:enso_games,id',
            'min_errors' => 'nullable|integer|min:0',
            'max_erros' => 'nullable|integer|min:0|gte:min_errors',
            'min_time' => 'nullable|integer|min:0',
            'max_time' => 'nullable|integer|gte:min_time',
        ]);

        $collectionGame = $ensoCollection->collectionGames()->create($validated);

        return redirect()->back()->with('success', 'Juego añadido a la colección.');
    }

    // Actualizar parámetros del juego en la colección
    public function update(Request $request, EnsoCollection $ensoCollection, EnsoCollectionGame $collectionGame)
    {
        $validated = $request->validate([
            'min_errors' => 'nullable|integer|min:0',
            'max_errors' => 'nullable|integer|min:0',
            'min_time' => 'nullable|integer|min:0',
            'max_time' => 'nullable|integer|min:0',
        ]);

        $collectionGame->update($validated);

        return redirect()->back()->with('success', 'Parámetros actualizados.');
    }

    // Quitar un juego de la colección
    public function destroy(EnsoCollection $ensoCollection, EnsoCollectionGame $collectionGame)
    {
        $collectionGame->delete();

        return redirect()->back()->with('success', 'Juego eliminado de la colección.');
    }
}
