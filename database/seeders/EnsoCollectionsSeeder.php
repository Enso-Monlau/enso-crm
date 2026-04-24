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
            ],
            [
                'name' => 'Colección Evaluación Inicial',
                'description' => 'Colección para los alumnos de la ESO',
            ]
        ];

        foreach ($collections as $collection) {
            \DB::table('enso_collections')->updateOrInsert(
                array_merge($collection, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
