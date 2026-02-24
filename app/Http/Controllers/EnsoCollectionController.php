<?php

namespace App\Http\Controllers;

use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EnsoCollectionController extends Controller
{
    
    public function index(): Response
    {
        $collections = EnsoCollection::with(['games', 'courses'])
            ->withCount('games')
            ->paginate(15);

        return Inertia::render('Enso/Collections/Index', [
            'collections' => $collections,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Enso/Collections/Create', [
            'games' => EnsoGame::select('id', 'name')->get(),
            'courses' => Course::select('id', 'name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50',
            'description' => 'nullable|string',
            'course_id' => 'nullable|exists:courses,id',
            'tags' => 'nullable|string|max:50',
            'due_date' => 'nullable|date',
            'game_ids' => 'nullable|array',
            'game_ids.*' => 'exists:enso_games,id',
            'course_ids' => 'nullable|array',
            'course_ids' => 'exists:courses,id',
        ]);

        $collection = EnsoCollection::create($validated);

        // Asignar juegos con parámetros por defecto
        if (!empty($validated['game_ids'])) {
            foreach ($validated['game_ids'] as $gameId) {
                $collection->collectionGames()->create(['game_id' => $gameId]);
            }
        }

        // Asignar cursos adicionales
        if (!empty($validated['course_ids'])) {
            $collection->courses()->sync($validated['course_ids']);
        }

        return redirect()->route('enso.collections.index')->with('success', 'Colección creada.');
    }

    public function show(EnsoCollection $ensoCollection): Response
    {
        $ensoCollection->load([
            'games',
            'courses',
            'collectionGames.game',
        ]);

        return Inertia::render('Enso/Collections/Show', [
            'collection' => $ensoCollection,
        ]);
    }

    public function edit(EnsoCollection $ensoCollection): Response
    {
        $ensoCollection->load('games', 'courses');

        return Inertia::render('Enso/Collections/Edit', [
            'collection' => $ensoCollection,
            'games' => EnsoGame::select('id', 'name')->get(),
            'courses' => Course::select('id', 'name')->get(),
        ]);
    }
    
    public function update(Request $request, EnsoCollection $ensoCollection)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:50',
            'description' => 'nullable|string',
            'course_id' => 'nullable|exists:courses,id',
            'tags' => 'nullable|string|max:50',
            'due_date' => 'nullable|date',
        ]);

        $ensoCollection->update($validated);

        return redirect()->route('enso.collections.show', $ensoCollection)->with('success', 'Colección actualizada.');
    }

    public function destroy(EnsoCollection $ensoCollection)
    {
        $ensoCollection->delete(); // SoftDelete

        return redirect()->route('enso.collections.index')->with('success', 'Colección eliminada,');
    }
}
