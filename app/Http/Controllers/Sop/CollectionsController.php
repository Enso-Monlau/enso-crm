<?php

namespace App\Http\Controllers\Sop;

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
        $query = EnsoCollection::query()->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where('name', 'ilike', "%{$search}%");
        }

        if ($tag = $request->input('tag')) {
            $query->whereJsonContains('tags', $tag);
        }

        $collections = $query->latest()->get();

        $availableTags = $collections
            ->flatMap(fn($c) => $c->tags ?? [])
            ->unique()->sort()->values();

        return Inertia::render('Sop/Library/Collections', [
            'collections'   => $collections->map(fn($c) => [
                'id'          => (string) $c->id,
                'name'        => $c->name,
                'description' => $c->description ?? '',
                'tags'        => $c->tags ?? [],
                'stages'      => [],
                'gamesCount'  => 0,
            ]),
            'filters'       => $request->only(['search', 'tag']),
            'availableTags' => $availableTags,
        ]);
    }

    public function edit($id)
    {
        $collection = EnsoCollection::with(['games', 'groups'])->findOrFail($id);

        $availableGames = EnsoGame::whereNotIn('id', $collection->games->pluck('id'))
            ->get()
            ->map(fn($game) => [
                'id'    => $game->id,
                'name'  => $game->name,
                'icon'  => $game->icon,
                'color' => $game->color,
            ]);

        return Inertia::render('Sop/Library/CollectionForm', [
            'collection' => [
                'id'          => $collection->id,
                'name'        => $collection->name,
                'description' => $collection->description,
                'dueDate'     => $collection->due_date?->format('Y-m-d\TH:i'),
                'tags'        => $collection->tags ?? [],
                'groups'      => $collection->groups->map(fn($g) => ['id' => (string) $g->id, 'name' => $g->name])->values()->toArray(),
                'games'       => $collection->games->map(fn($g) => [
                    'id'        => (string) $g->id,
                    'name'      => $g->name,
                    'icon'      => $g->icon,
                    'color'     => $g->color,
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
            'tags'                              => 'nullable|array',
            'tags.*'                            => 'string|max:50',
            'groups'                            => 'array',
            'groups.*.id'                       => 'required|exists:enso_groups,id',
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
                'tags'        => $validate['tags'] ?? [],
            ]);

            $groupIds = collect($validate['groups'] ?? [])->pluck('id');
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
        return Inertia::render('Sop/Library/CollectionForm', [
            'availableGames' => EnsoGame::select('id', 'name', 'icon', 'color')->orderBy('name')->get()
                ->map(fn($g) => ['id' => $g->id, 'name' => $g->name, 'icon' => $g->icon, 'color' => $g->color]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'                              => 'required|string|max:255',
            'description'                       => 'nullable|string',
            'dueDate'                           => 'nullable|date',
            'tags'                              => 'nullable|array',
            'tags.*'                            => 'string|max:50',
            'groups'                            => 'array',
            'groups.*.id'                       => 'required|exists:enso_groups,id',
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
                'tags'        => $data['tags'] ?? [],
            ]);

            $groupIds = collect($data['groups'] ?? [])->pluck('id');
            if ($groupIds->isNotEmpty()) {
                $collection->groups()->sync($groupIds);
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

        return redirect()->route('sop.collections.index')->with('success', 'Colección creada');
    }

    public function destroy($id)
    {
        EnsoCollection::findOrFail($id)->delete();
        return back();
    }
}
