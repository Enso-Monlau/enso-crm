<?php

namespace Database\Seeders;

use App\Models\EnsoCollection;
use App\Models\EnsoCollectionGame;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoCollectionsGamesSeeder extends Seeder
{
    public function run(): void
    {
        $colAbril = EnsoCollection::where('name', 'Colección Abril 2026')->first();
        $colEval  = EnsoCollection::where('name', 'Colección Evaluación Inicial')->first();

        $assignments = [
            // ── Colección Abril 2026 ──────────────────────────────────────────
            [
                'collection' => $colAbril,
                'game_name'  => 'Known Words',
                'data' => [
                    'xp'         => 50,
                    'risk_rules' => [
                        ['level' => 'bajo',  'minTime' => null, 'maxTime' => 45,  'minErrors' => 6, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 46,   'maxTime' => 120, 'minErrors' => 2, 'maxErrors' => 5],
                        ['level' => 'alto',  'minTime' => 121,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 1],
                    ],
                ],
            ],
            [
                'collection' => $colAbril,
                'game_name'  => 'Go / No-Go',
                'data' => [
                    'xp'         => 75,
                    'risk_rules' => [
                        ['level' => 'alto',  'minTime' => null, 'maxTime' => 60,  'minErrors' => 4, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 61,   'maxTime' => 180, 'minErrors' => 1, 'maxErrors' => 3],
                        ['level' => 'bajo',  'minTime' => 181,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 0],
                    ],
                ],
            ],
            [
                'collection' => $colAbril,
                'game_name'  => 'Visual Memory',
                'data' => [
                    'xp'         => 60,
                    'risk_rules' => [
                        ['level' => 'bajo',  'minTime' => null, 'maxTime' => 60,  'minErrors' => 3, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 61,   'maxTime' => 150, 'minErrors' => 1, 'maxErrors' => 2],
                        ['level' => 'alto',  'minTime' => 151,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 0],
                    ],
                ],
            ],
            [
                'collection' => $colAbril,
                'game_name'  => 'Atención sostenida',
                'data' => [
                    'xp'         => 70,
                    'risk_rules' => [
                        ['level' => 'alto',  'minTime' => null, 'maxTime' => 60,  'minErrors' => 5, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 61,   'maxTime' => 150, 'minErrors' => 2, 'maxErrors' => 4],
                        ['level' => 'bajo',  'minTime' => 151,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 1],
                    ],
                ],
            ],

            // ── Colección Evaluación Inicial ──────────────────────────────────
            [
                'collection' => $colEval,
                'game_name'  => 'Torre de Hanoi',
                'data' => [
                    'xp'         => 100,
                    'risk_rules' => [
                        ['level' => 'alto',  'minTime' => null, 'maxTime' => 120, 'minErrors' => 3, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 121,  'maxTime' => 360, 'minErrors' => 1, 'maxErrors' => 2],
                        ['level' => 'bajo',  'minTime' => 361,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 0],
                    ],
                ],
            ],
            [
                'collection' => $colEval,
                'game_name'  => 'Trail Making',
                'data' => [
                    'xp'         => 80,
                    'risk_rules' => [
                        ['level' => 'alto',  'minTime' => null, 'maxTime' => 90,  'minErrors' => 4, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 91,   'maxTime' => 240, 'minErrors' => 1, 'maxErrors' => 3],
                        ['level' => 'bajo',  'minTime' => 241,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 0],
                    ],
                ],
            ],
            [
                'collection' => $colEval,
                'game_name'  => 'Reverse Sequence Memory',
                'data' => [
                    'xp'         => 90,
                    'risk_rules' => [
                        ['level' => 'alto',  'minTime' => null, 'maxTime' => 60,  'minErrors' => 4, 'maxErrors' => null],
                        ['level' => 'medio', 'minTime' => 61,   'maxTime' => 180, 'minErrors' => 1, 'maxErrors' => 3],
                        ['level' => 'bajo',  'minTime' => 181,  'maxTime' => null,'minErrors' => 0, 'maxErrors' => 0],
                    ],
                ],
            ],
        ];

        foreach ($assignments as $item) {
            if (!$item['collection']) {
                $this->command->warn("Colección no encontrada, se omite.");
                continue;
            }

            $game = DB::table('enso_games')->where('name', $item['game_name'])->first();

            if (!$game) {
                $this->command->warn("Juego no encontrado: {$item['game_name']}");
                continue;
            }

            EnsoCollectionGame::updateOrCreate(
                ['collection_id' => $item['collection']->id, 'game_id' => $game->id],
                $item['data']
            );
        }
    }
}
