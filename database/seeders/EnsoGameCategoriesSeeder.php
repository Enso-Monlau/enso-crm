<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoGameCategoriesSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'id'          => 1,
                'name'        => 'Lenguaje',
                'description' => 'Juegos de procesamiento lingüístico, vocabulario y reconocimiento léxico.',
            ],
            [
                'id'          => 2,
                'name'        => 'Atención',
                'description' => 'Juegos de vigilancia continua, control inhibitorio y atención selectiva.',
            ],
            [
                'id'          => 3,
                'name'        => 'Memoria',
                'description' => 'Juegos de memoria de trabajo, memoria espacial y recuerdo de secuencias.',
            ],
            [
                'id'          => 4,
                'name'        => 'Planificación',
                'description' => 'Juegos de funciones ejecutivas, planificación estratégica y razonamiento lógico.',
            ],
            [
                'id'          => 5,
                'name'        => 'Visuoespacial',
                'description' => 'Juegos de razonamiento espacial, percepción visual y discriminación de formas.',
            ],
            [
                'id'          => 6,
                'name'        => 'Musical',
                'description' => 'Juegos de memoria auditiva, ritmo y reproducción de secuencias melódicas.',
            ],
            [
                'id'          => 7,
                'name'        => 'Multilingüe',
                'description' => 'Juegos cognitivos adaptados al procesamiento del lenguaje en múltiples idiomas.',
            ],
        ];

        foreach ($categories as $category) {
            DB::table('enso_game_categories')->updateOrInsert(
                ['id' => $category['id']],
                $category
            );
        }
    }
}
