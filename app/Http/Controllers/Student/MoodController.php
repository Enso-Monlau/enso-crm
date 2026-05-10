<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\EnsoStudentMood;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MoodController extends Controller
{
    /**
     * POST /student/mood
     *
     * Registra el mood del alumno para hoy.
     * Solo se guarda un mood por alumno por día (updateOrCreate).
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'mood' => 'required|in:bad,regular,good,great',
        ]);

        EnsoStudentMood::updateOrCreate(
            ['student_id' => Auth::id(), 'date' => today()],
            ['mood'       => $data['mood']]
        );

        return back();
    }
}
