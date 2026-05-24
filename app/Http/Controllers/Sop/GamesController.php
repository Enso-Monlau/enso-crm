<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoGame;
use App\Models\EnsoGameCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class GamesController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Sop/Library/Exercises', [
            'games' => EnsoGame::when($request->search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%");
            })
                ->when($request->categories, function ($query, $categories) {
                    $ids = array_filter(explode(',', $categories));
                    $query->whereIn('category_id', $ids);
                })
                ->with('category')
                ->latest()
                ->get()
                ->map(fn($g) => [
                    'id'          => (string) $g->id,
                    'name'        => $g->name,
                    'description' => $g->description,
                    'path'        => $g->path,
                    'slug'        => $g->slug,
                    'icon'        => $g->icon,
                    'color'       => $g->color,
                    'category'    => $g->category ? ['id' => (string) $g->category->id, 'name' => $g->category->name] : null,
                ]),

            'categories' => EnsoGameCategory::orderBy('name')->get()->map(fn($cat) => [
                'value' => $cat->id,
                'label' => $cat->name,
            ])->prepend(['value' => '', 'label' => 'Todas las categorías']),

            'filters' => [
                'search'     => $request->search ?? '',
                'categories' => $request->categories ?? '',
            ],
        ]);
    }

    public function update(Request $request, string $id)
    {
        $game = EnsoGame::findOrFail($id);

        $data = $request->validate([
            'description' => 'nullable|string',
            'category_id' => 'required|exists:enso_game_categories,id',
            'icon'        => 'nullable|string|max:50',
            'color'       => 'nullable|string|max:7',
        ]);

        DB::transaction(function () use ($game, $data) {
            $game->update($data);
        });

        return back();
    }
}
