<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoCollectionsSeeder extends Seeder
{
    public function run(): void
    {
        $collections = [
            [
                'name'        => 'Colección Abril 2026',
                'description' => 'Colección de evaluación cognitiva para alumnos de 1r i 2n ESO.',
                'due_date'    => '2026-06-20 23:59:59',
            ],
            [
                'name'        => 'Colección Evaluación Inicial',
                'description' => 'Colección de evaluación inicial para alumnos de FP DAW.',
                'due_date'    => '2026-06-20 23:59:59',
            ],
        ];

        foreach ($collections as $collection) {
            DB::table('enso_collections')->updateOrInsert(
                ['name' => $collection['name']],
                array_merge($collection, ['updated_at' => now(), 'created_at' => now()])
            );
        }
    }
}
