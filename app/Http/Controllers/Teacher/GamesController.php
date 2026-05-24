<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoGame;
use App\Models\EnsoGameCategory;
use Illuminate\Http\Request;
use Inertia\Inertia;

class GamesController extends Controller
{
    public function index(Request $request){
        return Inertia::render('Teacher/Library/Exercises', [
            'games' => EnsoGame::when($request->search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%");
            })
                ->when($request->categories, function ($query, $categories) {
                    $ids = array_filter(explode(',', $categories));
                    $query->whereIn('category_id', $ids);
                })
                ->with('category')
                ->latest()
                ->get(),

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
}
