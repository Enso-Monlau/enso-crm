<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\AnalyzeGameSession;
use App\Jobs\GenerateStudentInsight;
use App\Models\EnsoCollectionGame;
use App\Models\EnsoGameSession;
use App\Services\RiskCalculatorService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class GamesController extends Controller
{
    /**
     * POST /api/games/{collectionGameId}/result
     *
     * Guarda la sesión de juego completada por el alumno autenticado.
     * Los parámetros de EnsoCollectionGame (min_errors, max_errors, min_time, max_time)
     * son configuración de la sesión para que el SOP los consulte — el sistema
     * no evalúa si la sesión es "válida" o no.
     */
    public function result(Request $request, string $collectionGameId)
    {
        $data = $request->validate([
            'numErrors' => 'required|integer|min:0',
            'duration'  => 'required|integer|min:0',  // milisegundos
            'detail'    => 'nullable|array',           // datos por ensayo, específicos del juego
        ]);

        $collectionGame = EnsoCollectionGame::findOrFail($collectionGameId);

        $session = EnsoGameSession::create([
            'collection_game_id' => $collectionGame->id,
            'student_id'         => Auth::id(),
            'data'               => [
                'numErrors' => $data['numErrors'],
                'duration'  => $data['duration'],
                'detail'    => $data['detail'] ?? [],
            ],
            'played_at' => now(),
        ]);

        AnalyzeGameSession::dispatch($session->id);

        // GenerateStudentInsight::dispatch(Auth::id());

        (new RiskCalculatorService())->compute(Auth::id());

        return response()->json(['sessionId' => $session->id]);
    }
}
