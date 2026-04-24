<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoGame;
use Illuminate\Http\Request;
use Inertia\Inertia;

class GamesController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('Admin/Library/Exercises', [
            'games' => EnsoGame::when($request->search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%");
            })
                ->when($request->category, function ($query, $category) {
                    $query->where('category', $category);
                })
                ->get(),

            'categories' => [
                ['value' => 'attention', 'label' => 'Atención'],
                ['value' => 'language', 'label' => 'Lenguaje'],
                ['value' => 'planning', 'label' => 'Planificación'],
            ],

            'filters' => [
                'search' => $request->search ?? '',
                'category' => $request->category ?? ''
            ],
        ]);
    }
}
