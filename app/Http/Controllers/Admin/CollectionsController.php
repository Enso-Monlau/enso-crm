<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use App\Models\EnsoGroup;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CollectionsController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Admin/Library/Collections', [
            'collections' => EnsoCollection::all(),
            'filters'     => $request->only(['search']),
        ]);
    }

    public function edit($id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id);

        $availableGames = EnsoGame::whereNotIn('id', $collection->games->pluck('id'))
            ->get()
            ->map(fn($game) => [
                'id'       => $game->id,
                'name'     => $game->name,
                'iconType' => $game->category ?? 'box',
            ]);

        return Inertia::render('Admin/Library/CollectionForm', [
            'collection' => [
                'id'          => $collection->id,
                'name'        => $collection->name,
                'description' => $collection->description,
                'dueDate'     => $collection->due_date?->format('Y-m-d'),
                'groups'      => $collection->groups->pluck('name')->toArray(),
                'tags'        => [],
                'games'       => $collection->games->map(fn($g) => [
                    'id'        => (string) $g->id,
                    'name'      => $g->name,
                    'iconType'  => $g->category ?? 'box',
                    'riskRules' => json_decode($g->pivot->risk_rules ?? '[]', true) ?? [],
                    'xp'        => $g->pivot->xp,
                ]),
            ],
            'availableGames' => $availableGames,
        ]);
    }

    public function update(Request $request, $id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id);

        $validate = $request->validate([
            'name'                              => 'required|string|max:255',
            'description'                       => 'nullable|string',
            'dueDate'                           => 'nullable|date',
            'groups'                            => 'array',
            'games'                             => 'array',
            'games.*.id'                        => 'required|exists:enso_games,id',
            'games.*.riskRules'                 => 'nullable|array',
            'games.*.riskRules.*.level'         => 'nullable|string|in:alto,medio,bajo',
            'games.*.riskRules.*.minTime'       => 'nullable|integer|min:0',
            'games.*.riskRules.*.maxTime'       => 'nullable|integer|min:0',
            'games.*.riskRules.*.minErrors'     => 'nullable|integer|min:0',
            'games.*.riskRules.*.maxErrors'     => 'nullable|integer|min:0',
            'games.*.xp'                        => 'nullable|integer|min:0',
        ]);

        DB::transaction(function () use ($collection, $validate) {
            $collection->update([
                'name'        => $validate['name'],
                'description' => $validate['description'],
                'due_date'    => $validate['dueDate'] ?? null,
            ]);

            $groupIds = collect($validate['groups'] ?? [])
                ->map(fn($g) => is_array($g) ? $g['id'] : $g);
            $collection->groups()->sync($groupIds);

            $gamesData = [];
            foreach ($validate['games'] ?? [] as $game) {
                $gamesData[$game['id']] = [
                    'risk_rules' => !empty($game['riskRules']) ? json_encode($game['riskRules']) : null,
                    'xp'         => $game['xp'] ?? null,
                ];
            }
            $collection->games()->sync($gamesData);
        });

        return back();
    }

    public function create()
    {
        return Inertia::render('Admin/Library/CollectionForm', [
            'availableGames'  => EnsoGame::select('id', 'name')->get()
                ->map(fn($g) => ['id' => $g->id, 'name' => $g->name, 'iconType' => 'box']),
            'availableGroups' => EnsoGroup::select('id', 'name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'                              => 'required|string|max:255',
            'description'                       => 'nullable|string',
            'dueDate'                           => 'nullable|date',
            'groups'                            => 'array',
            'games'                             => 'array',
            'games.*.id'                        => 'required|exists:enso_games,id',
            'games.*.riskRules'                 => 'nullable|array',
            'games.*.riskRules.*.level'         => 'nullable|string|in:alto,medio,bajo',
            'games.*.riskRules.*.minTime'       => 'nullable|integer|min:0',
            'games.*.riskRules.*.maxTime'       => 'nullable|integer|min:0',
            'games.*.riskRules.*.minErrors'     => 'nullable|integer|min:0',
            'games.*.riskRules.*.maxErrors'     => 'nullable|integer|min:0',
            'games.*.xp'                        => 'nullable|integer|min:0',
        ]);

        DB::transaction(function () use ($data) {
            $collection = EnsoCollection::create([
                'name'        => $data['name'],
                'description' => $data['description'],
                'due_date'    => $data['dueDate'] ?? null,
            ]);

            if (!empty($data['groups'])) {
                $collection->groups()->sync($data['groups']);
            }

            $pivotData = [];
            foreach ($data['games'] ?? [] as $game) {
                $pivotData[$game['id']] = [
                    'risk_rules' => !empty($game['riskRules']) ? json_encode($game['riskRules']) : null,
                    'xp'         => $game['xp'] ?? null,
                ];
            }
            $collection->games()->sync($pivotData);
        });

        return redirect()->route('admin.collections.index')->with('success', 'Colección creada');
    }

    public function destroy($id)
    {
        EnsoCollection::findOrFail($id)->delete();
        return back();
    }
}
