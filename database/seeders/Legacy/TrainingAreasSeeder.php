<?php

namespace Database\Seeders\Legacy;

use App\Models\TrainingArea;
use Illuminate\Database\Seeder;

class TrainingAreasSeeder extends Seeder
{
    public function run(): void
    {
        /** Training Areas */
        $areas = [
            ['name' => 'Informática', 'description' => 'Área de informática'],
            ['name' => 'Administración', 'description' => 'Área administrativa'],
            ['name' => 'Comercio', 'description' => 'Área comercial'],
        ];

        TrainingArea::insert($areas);
    }
}
