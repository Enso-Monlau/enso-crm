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
        $coleccionAtencion = EnsoCollection::where('name', 'Batería de Atención')->first();
        $coleccionPlanificacion = EnsoCollection::where('name', 'Retos de Lógica')->first();

        $gonogo = EnsoGame::where('slug', 'go-no-go')->first();
        $hanoi = EnsoGame::where('slug', 'tower-of-hanoi')->first();
        $words = EnsoGame::where('slug', 'known-words')->first();

        // 2. Inserciones en la tabla pivot
        // Usamos updateOrCreate para evitar errores si ejecutas el seeder dos veces

        if ($coleccionAtencion && $gonogo) {
            EnsoCollectionGame::updateOrCreate(
                ['collection_id' => $coleccionAtencion->id, 'game_id' => $gonogo->id],
                [
                    'min_errors' => 0,
                    'max_errors' => 5,
                    'min_time' => 60,
                    'max_time' => 300,
                ]
            );
        }

        if ($coleccionAtencion && $words) {
            EnsoCollectionGame::updateOrCreate(
                ['collection_id' => $coleccionAtencion->id, 'game_id' => $words->id],
                [
                    'min_errors' => 2,
                    'max_errors' => 10,
                    'min_time' => 45,
                    'max_time' => 180,
                ]
            );
        }

        if ($coleccionPlanificacion && $hanoi) {
            EnsoCollectionGame::updateOrCreate(
                ['collection_id' => $coleccionPlanificacion->id, 'game_id' => $hanoi->id],
                [
                    'min_errors' => 0,
                    'max_errors' => 3,
                    'min_time' => 120,
                    'max_time' => 600,
                ]
            );
        }
    }
}
