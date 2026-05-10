<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Api\GamesController as ApiGamesController;
use Illuminate\Http\Request;

class GamesController extends ApiGamesController
{
    /**
     * POST /student/game/{collectionGameId}/result
     *
     * Inertia-friendly wrapper del endpoint de resultado.
     * El Dashboard llama a este endpoint con router.post() de Inertia.
     * Reutiliza la lógica de guardado de ApiGamesController y devuelve back()
     * para que Inertia refresque los props de la página.
     */
    public function result(Request $request, string $collectionGameId)
    {
        parent::result($request, $collectionGameId);
        return back();
    }
}
