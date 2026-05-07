<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CollectionsController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Teacher/Library/Collections', [
            'collections' => EnsoCollection::all(), //solo las que pertenecen al grupo del teacher
            'filters' => $request->only(['search']),
        ]);
    }

    public function edit($id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id); //más adelante añadir tags
        $availableGames = EnsoGame::whereNotIn('id', $collection->games->pluck('id'))
            ->get()
            ->map(fn($game) => [
                'id' => $game->id,
                'name' => $game->name,
                'iconType' => $game->category ?? 'box',
            ]);

        return Inertia::render('Teacher/Library/CollectionForm', [
            'collection' => $collection,
            'availableGames' => $availableGames,
        ]);
    }


        public function update(Request $request, $id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id);
        $validate = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'groups' => 'array',
            'games' => 'array',
            'games.*.id' => 'required|exists:enso_games,id',
            'games.*.min_errors' => 'nullable|integer',
            'games.*.max_errors' => 'nullable|integer',
            'games.*.min_time' => 'nullable|integer',
            'games.*.max_time' => 'nullable|integer',
        ]);

        DB::transaction(function () use ($collection, $validate) {
            $collection->update([
                'name' => $validate['name'],
                'description' => $validate['description'],
            ]);

            if (isset($validate['groups'])) {
                $groupIds = collect($validate['groups'])->map(fn($g) => is_array($g) ? $g['id'] : $g);
                $collection->groups()->sync($groupIds);
            } else {
                $collection->groups()->sync([]);
            }

            $gamesData = [];
            if (isset($validate['games'])) {
                foreach ($validate['games'] as $game) {
                    $gamesData[$game['id']] = [
                        'min_errors' => $game['min_errors'] ?? 0,
                        'max_errors' => $game['max_errors'] ?? 0,
                        'min_time' => $game['min_time'] ?? 0,
                        'max_time' => $game['max_time'] ?? 0,
                    ];
                }
            }

            $collection->games()->sync($gamesData);
        });
        return back();
    }

}
