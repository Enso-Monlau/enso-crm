<?php

namespace Database\Seeders;

use App\Models\EnsoCollection;
use App\Models\EnsoCollectionGame;
use App\Models\EnsoGame;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnsoCollectionsGamesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
       $colAbril = EnsoCollection::where('name', 'Colección Abril 2026')->first();
        $colEval = EnsoCollection::where('name', 'Colección Evaluación Inicial')->first();

        // 2. Definimos las asignaciones
        // Usamos los IDs que forzaste en EnsoGamesSeeder
        $assignments = [
            [
                'collection' => $colAbril,
                'game_id'    => 1, // Known Words
                'data'       => ['min_errors' => 2, 'max_errors' => 10, 'min_time' => 45, 'max_time' => 180]
            ],
            [
                'collection' => $colAbril,
                'game_id'    => 9, // Go / No-Go
                'data'       => ['min_errors' => 0, 'max_errors' => 5, 'min_time' => 60, 'max_time' => 300]
            ],
            [
                'collection' => $colEval,
                'game_id'    => 18, // Torre de Hanoi
                'data'       => ['min_errors' => 0, 'max_errors' => 3, 'min_time' => 120, 'max_time' => 600]
            ],
        ];

        foreach ($assignments as $item) {
            // Verificamos que la colección exista (por si cambias el nombre en el otro seeder)
            if ($item['collection']) {
                EnsoCollectionGame::updateOrCreate(
                    [
                        'collection_id' => $item['collection']->id,
                        'game_id'       => $item['game_id']
                    ],
                    $item['data']
                );
            }
        }
    }
}
