<?php

namespace App\Http\Controllers;
use App\Models\EnsoUserGame;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EnsoUserGameController extends Controller
{
    // Ver historial de un estudiante
    public function studentHistory(int $studentId): Response
    {
        $history = EnsoUserGame::with(['collectionGame.game', 'collectionGame.collection'])
            ->where('student_id', $studentId)
            ->orderByDesc('played_at')
            ->get();
        
        return Inertia::render('Enso/UserGames/History', [
            'studentId' => $studentId,
            'history' => $history,
        ]);
    }

    // Registrar sesión de juego
    public function store(Request $request)
    {
        $validated = $request->validate([
            'game_id' => 'required|exists:enso_collections_games,id',
            'student_id' => 'required|exists:enso_users,id',
            'num_errors' => 'nullable|integer|min:0',
            'duration' => 'nullable|integer|min:0',
            'played_at' => 'nullable|date',
        ]);

        // Upsert por clave compuesta (game_id + student_id)
        EnsoUserGame::updateOrCreate(
            ['game_id' => $validated['game_id'], 'student_id' => $validated['student_id']],
            [
                'num_errors' => $validated['num_errors'] ?? null,
                'duration' => $validated['duration'] ?? null,
                'played_at' => $validated['played_at'] ?? now(),
            ]
        );

        return redirect()->back()->with('success', 'Sesión registrada.');
    }
}
