<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CollectionsController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Teacher/Library/Collections', [
            'collections' => EnsoCollection::latest()->get(),
            'filters'     => $request->only(['search']),
        ]);
    }

    public function edit($id)
    {
        $collection = EnsoCollection::with(['games', 'groups' => fn ($q) => $q->withCount('ensoUsers')])->findOrFail($id);

        $availableGames = EnsoGame::whereNotIn('id', $collection->games->pluck('id'))
            ->orderBy('name')
            ->get()
            ->map(fn($game) => [
                'id'       => $game->id,
                'name'     => $game->name,
                'icon'  => $game->icon,
                'color' => $game->color,
            ]);

        return Inertia::render('Teacher/Library/CollectionForm', [
            'collection' => [
                'id'          => $collection->id,
                'name'        => $collection->name,
                'description' => $collection->description,
                'dueDate'     => $collection->due_date?->format('Y-m-d\TH:i'),
                'groups'      => $collection->groups->map(fn($g) => ['id' => (string) $g->id, 'name' => $g->name, 'studentsCount' => $g->enso_users_count])->values()->toArray(),
                'tags'        => [],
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
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string',
            'groups'      => 'array',
            'groups.*.id' => 'required|exists:enso_groups,id',
            'games'       => 'array',
            'games.*.id'  => 'required|exists:enso_games,id',
        ]);

        $myGroupIds = Auth::user()->managedGroups()->pluck('enso_groups.id')->map(fn ($id) => (string) $id)->toArray();

        DB::transaction(function () use ($collection, $validate, $myGroupIds) {
            $collection->update([
                'name'        => $validate['name'],
                'description' => $validate['description'],
            ]);

            $groupIds = collect($validate['groups'] ?? [])
                ->pluck('id')
                ->filter(fn ($id) => in_array($id, $myGroupIds))
                ->values();
            $collection->groups()->sync($groupIds);

            $gamesData = [];
            foreach ($validate['games'] ?? [] as $game) {
                $gamesData[$game['id']] = [];
            }
            $collection->games()->sync($gamesData);
        });

        return back();
    }
}
