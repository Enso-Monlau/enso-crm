<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CollectionsController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Admin/Library/Collections', [
            'collections' => EnsoCollection::all(), //coger aquellas cuyo no esten eliminadas por softedeletes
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

        return Inertia::render('Admin/Library/CollectionForm', [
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
            'groups' => 'array',           // IDs de grupos: [1, 2...]
            'games' => 'array',           // Array de objetos con params pivot
            'games.*.id' => 'required|exists:enso_games,id',
            'games.*.min_errors' => 'nullable|integer',
            'games.*.max_errors' => 'nullable|integer',
            'games.*.min_time' => 'nullable|integer',
            'games.*.max_time' => 'nullable|integer',
        ]);

        DB::transaction(function () use ($collection, $validate) {
            // Actualizar datos básicos
            $collection->update([
                'name' => $validate['name'],
                'description' => $validate['description'],
            ]);

            // 3. Sincronizar Grupos (Igual que haces en UsersController para que sea seguro)
            if (isset($validate['groups'])) {
                // Si mandas objetos, extraemos solo los IDs. Si mandas IDs, se queda igual.
                $groupIds = collect($validate['groups'])->map(fn($g) => is_array($g) ? $g['id'] : $g);
                $collection->groups()->sync($groupIds);
            } else {
                $collection->groups()->sync([]);
            }

            // 4. Sincronizar Juegos con Pivot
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
