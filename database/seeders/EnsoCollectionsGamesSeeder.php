<?php

namespace Database\Seeders;

use App\Models\EnsoCollection;
use App\Models\EnsoCollectionGame;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoCollectionsGamesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $colAbril = EnsoCollection::where('name', 'Colección Abril 2026')->first();
        $colEval = EnsoCollection::where('name', 'Colección Evaluación Inicial')->first();

        // 2. Definimos las asignaciones usando el NOMBRE del juego
        $assignments = [
            [
                'collection' => $colAbril,
                'game_name' => 'Known Words',
                'data' => [
                    'risk_rules' => [
                        ['level' => 'bajo', 'minTime' => null, 'maxTime' => 45, 'minErrors' => 6, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 46, 'maxTime' => 120, 'minErrors' => 2, 'maxErrors' => 5],
                        ['level' => 'alto', 'minTime' => 121, 'maxTime' => null, 'minErrors' => 0, 'maxErrors' => 1],
                    ],
                    'xp' => 50,
                ],
            ],
            [
                'collection' => $colAbril,
                'game_name' => 'Go/No-Go',
                'data' => [
                    'risk_rules' => [
                        ['level' => 'alto', 'minTime' => null, 'maxTime' => 60, 'minErrors' => 4, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 61, 'maxTime' => 180, 'minErrors' => 1, 'maxErrors' => 3],
                        ['level' => 'bajo', 'minTime' => 181, 'maxTime' => null, 'minErrors' => 0, 'maxErrors' => 0],
                    ],
                    'xp' => 75,
                ],
            ],
            [
                'collection' => $colEval,
                'game_name' => 'Torre de Hanoi',
                'data' => [
                    'risk_rules' => [
                        ['level' => 'alto', 'minTime' => null, 'maxTime' => 120, 'minErrors' => 3, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 121, 'maxTime' => 360, 'minErrors' => 1, 'maxErrors' => 2],
                        ['level' => 'bajo', 'minTime' => 361, 'maxTime' => null, 'minErrors' => 0, 'maxErrors' => 0],
                    ],
                    'xp' => 100,
                ],
            ],
        ];

        foreach ($assignments as $item) {
            $game = DB::table('enso_games')->where('name', $item['game_name'])->first();

            if ($item['collection'] && $game) {
                EnsoCollectionGame::updateOrCreate(
                    [
                        'collection_id' => $item['collection']->id,
                        'game_id' => $game->id
                    ],
                    $item['data']
                );
            } else {
                $this->command->warn("No se pudo asignar: " . $item['game_name'] . " (Juego o Colección no encontrados)");
            }
        }
    }
}