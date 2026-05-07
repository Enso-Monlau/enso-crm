<?php

namespace Database\Seeders;

use App\Models\EnsoCollection;
use App\Models\EnsoGame;
use Illuminate\Database\Seeder;

class EnsoCollectionsSeeder extends Seeder
{
    public function run(): void
    {
        $collections = [
            [
                'name' => 'Colección Abril 2026',
                'description' => 'Colección para los alumnos de 1ESO',
                'due_date' => '2026-04-30 23:59:59',
            ],
            [
                'name' => 'Colección Evaluación Inicial',
                'description' => 'Colección para los alumnos de la ESO',
                'due_date' => '2026-04-30 23:59:59',
            ]
        ];

        foreach ($collections as $collection) {
            \DB::table('enso_collections')->updateOrInsert(
                array_merge($collection, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
