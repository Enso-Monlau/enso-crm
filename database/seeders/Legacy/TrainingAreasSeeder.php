<?php

namespace Database\Seeders\Legacy;

use App\Models\TrainingArea;
use Illuminate\Database\Seeder;

class TrainingAreasSeeder extends Seeder
{
    public function run(): void
    {
        /** Training Areas*/
        $areas = [
            ['name' => 'Automocion', 'description' => 'Formacion practica en mecanica, diagnosis y tecnologia del automovil.'],
            ['name' => 'Informatica', 'description' => 'Especializacion en desarrollo, sistemas y entornos digitales.'],
            ['name' => 'Empresa y Marketing', 'description' => 'Formacion en gestion empresarial, ventas, estrategia comercial y publicidad.'],
        ];

        foreach ($areas as $area) {
            TrainingArea::firstOrCreate(
                ['name' => $area['name']],
                ['description' => $area['description']]
            );
        }
    }
}
