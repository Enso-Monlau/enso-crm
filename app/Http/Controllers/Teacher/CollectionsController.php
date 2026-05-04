<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollection;
use Illuminate\Http\Request;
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

    
}
