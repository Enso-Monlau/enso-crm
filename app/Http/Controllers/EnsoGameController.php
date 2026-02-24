<?php

namespace App\Http\Controllers;

use App\Models\EnsoGame;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EnsoGameController extends Controller
{
    // Lista todos los juegos -> renderiza componente React
    public function index(): Response
    {
        $games = EnsoGame::withCount('collectionGames')->get();
        return Inertia::render('Enso/Games/Index', [
            'games' => $games,
        ]);
    }

    // Formulario de creación
    public function create(): Response
    {
        return Inertia::render('Enso/Games/Create');
    }

    // Guardar nuevo juego
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50|unique:enso_games',
            'description' => 'nullable|string',
            'path' => 'nullable|string',
        ]);

        $game = EnsoGame::create($validated);

        return redirect()->route('enso.games.show', $game)->with('success', 'Juego creado correctamente.');
    }

    // Ver un juego con sus colecciones
    public function show(EnsoGame $ensoGame): Response
    {
        $ensoGame->load('collections');

        return Inertia::render('Enso/Games/Show', [
            'game' => $ensoGame,
        ]);
    }

    // Formulario de edición
    public function edit(EnsoGame $ensoGame): Response
    {
        return Inertia::render('Enso/Games/Edit', [
            'game' => $ensoGame,
        ]);
    }

    // Actualizar juego
    public function update(Request $request, EnsoGame $ensoGame)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50|unique:enso_games,name,' . $ensoGame->id,
            'description' => 'nullable|string',
            'path' => 'nullable|string',
        ]);

        $ensoGame->update($validated);

        return redirect()->route('enso.games.index')->with('success', 'Juego actualizado.');
    }

    // Eliminar juego
    public function destroy(EnsoGame $ensoGame)
    {
        $ensoGame->delete();

        return redirect()->route('enso.games.index')->with('success', 'Juego eliminado.');
    }
}
