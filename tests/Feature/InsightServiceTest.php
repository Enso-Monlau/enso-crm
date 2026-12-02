<?php

/*
 * InsightService::analyze() debe fallar con un error claro cuando el
 * insight-service no devuelve un JSON válido (p. ej. HTTP 500 por un NaN),
 * en lugar de devolver null y provocar un TypeError en AnalyzeGameSession.
 */

use App\Jobs\AnalyzeGameSession;
use App\Models\EnsoGameMetric;
use App\Models\EnsoUser;
use App\Services\InsightService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

function gameSessionForTest(): int
{
    $student = EnsoUser::create(['source' => 'local', 'email' => 'alumno@enso.test', 'status' => 'active']);

    $categoryId = DB::table('enso_game_categories')->insertGetId(['name' => 'Atención']);
    $gameId = DB::table('enso_games')->insertGetId([
        'name' => 'Atención sostenida', 'description' => '-', 'category_id' => $categoryId,
        'path' => '-', 'slug' => 'sustained-attention', 'created_at' => now(), 'updated_at' => now(),
    ]);
    $collectionId = DB::table('enso_collections')->insertGetId([
        'name' => 'Colección', 'created_at' => now(), 'updated_at' => now(),
    ]);
    $collectionGameId = DB::table('enso_collections_games')->insertGetId([
        'collection_id' => $collectionId, 'game_id' => $gameId, 'created_at' => now(), 'updated_at' => now(),
    ]);

    return DB::table('enso_games_sessions')->insertGetId([
        'collection_game_id' => $collectionGameId,
        'student_id'         => $student->id,
        'data'               => json_encode(['numErrors' => 0, 'duration' => 1000, 'detail' => [['gameType' => 'sustained-attention']]]),
        'played_at'          => now(),
    ]);
}

it('lanza un error descriptivo si el insight-service responde 500', function () {
    Http::fake(['*/api/v1/analyze' => Http::response('Internal Server Error', 500)]);

    $sessionId = gameSessionForTest();

    expect(fn () => app(InsightService::class)->analyze($sessionId))
        ->toThrow(RuntimeException::class, "sesión {$sessionId} (HTTP 500)");
});

it('lanza un error descriptivo si la respuesta no trae métricas', function () {
    Http::fake(['*/api/v1/analyze' => Http::response(['detail' => 'error'], 200)]);

    $sessionId = gameSessionForTest();

    expect(fn () => app(InsightService::class)->analyze($sessionId))
        ->toThrow(RuntimeException::class);
});

it('guarda las métricas cuando el insight-service responde bien', function () {
    Http::fake(['*/api/v1/analyze' => Http::response([
        'metrics' => [[
            'cognitive_area' => 'sustained_attention', 'metric_key' => 'accuracy',
            'metric_value' => 95.0, 'confidence' => 0.9,
        ]],
        'insight_text' => 'Buena atención sostenida.',
        'confidence'   => 0.9,
    ], 200)]);

    $sessionId = gameSessionForTest();

    (new AnalyzeGameSession($sessionId))->handle(app(InsightService::class));

    expect(EnsoGameMetric::where('session_id', $sessionId)->pluck('metric_key')->all())->toBe(['accuracy']);
});
