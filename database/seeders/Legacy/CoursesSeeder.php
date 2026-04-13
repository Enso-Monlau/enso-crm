<?php

namespace Database\Seeders\Legacy;

use App\Models\Center;
use App\Models\Course;
use App\Models\TrainingArea;
use Illuminate\Database\Seeder;

class CoursesSeeder extends Seeder
{
    public function run(): void
    {
        /** Centers */
        $sg = Center::where('name', 'La Sagrera')->first();
        $mq = Center::where('name', 'La Maquinista')->first();

        /** Training areas */
        $aut = TrainingArea::where('name', 'Automocion')->first();
        $inf = TrainingArea::where('name', 'Informatica')->first();
        $ade = TrainingArea::where('name', 'Empresa y Marketing')->first();

        /** Courses */
        $courses = [
            [
                'name' => 'Sistemas Microinformaticos y Redes',
                'description' => 'SMX',
                'training_area_id' => $inf->id,
                'center_id' => $sg->id,
                'code' => 'SMX',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Administracion de Sistemas Informaticos en Red',
                'description' => 'ASIX',
                'training_area_id' => $inf->id,
                'center_id' => $sg->id,
                'code' => 'ASIX',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Desarrollo de Aplicaciones Web',
                'description' => 'DAW',
                'training_area_id' => $inf->id,
                'center_id' => $sg->id,
                'code' => 'DAW',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Desarrollo de Aplicaciones Multiplataforma',
                'description' => 'DAM',
                'training_area_id' => $inf->id,
                'center_id' => $sg->id,
                'code' => 'DAM',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Ciberseguridad en Entornos de las Tecnologias de la Informacion',
                'description' => 'Especializacion en Ciberseguridad',
                'training_area_id' => $inf->id,
                'center_id' => $sg->id,
                'code' => 'CYBER',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Electromecanica de Vehiculos Automoviles',
                'description' => 'GM Electromecanica',
                'training_area_id' => $aut->id,
                'center_id' => $mq->id,
                'code' => 'EMV',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Carroceria',
                'description' => 'GM Carroceria',
                'training_area_id' => $aut->id,
                'center_id' => $mq->id,
                'code' => 'CARRO',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Automocion',
                'description' => 'GS Automocion',
                'training_area_id' => $aut->id,
                'center_id' => $mq->id,
                'code' => 'AUTO',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Gestion Administrativa',
                'description' => 'GM Administracion',
                'training_area_id' => $ade->id,
                'center_id' => $sg->id,
                'code' => 'GA',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Administracion y Finanzas',
                'description' => 'GS Administracion',
                'training_area_id' => $ade->id,
                'center_id' => $sg->id,
                'code' => 'AF',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Marketing y Publicidad',
                'description' => 'GS Marketing',
                'training_area_id' => $ade->id,
                'center_id' => $sg->id,
                'code' => 'MK',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Comercio Internacional',
                'description' => 'GS Comercio Internacional',
                'training_area_id' => $ade->id,
                'center_id' => $sg->id,
                'code' => 'CI',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Actividades Comerciales',
                'description' => 'GM Comercio',
                'training_area_id' => $ade->id,
                'center_id' => $sg->id,
                'code' => 'AC',
                'study_type' => 'FP'
            ],
        ];

        foreach ($courses as $course) {
            Course::firstOrCreate(
                [
                    'code' => $course['code'],
                ],
                [
                    'name' => $course['name'],
                    'description' => $course['description'],
                    'training_area_id' => $course['training_area_id'],
                    'center_id' => $course['center_id'],
                    'study_type' => $course['study_type'],
                ]
            );
        }
    }
}
