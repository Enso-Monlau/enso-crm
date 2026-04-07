<?php

namespace Database\Seeders\Legacy;

use App\Models\Course;
use Illuminate\Database\Seeder;

class CoursesSeeder extends Seeder
{
    public function run(): void
    {
        /** Courses */
        $courses = [
            [
                'name' => 'Desarrollo de Aplicaciones Web',
                'description' => 'DAW',
                'training_area_id' => 1,
                'center_id' => 1,
                'code' => 'DAW',
                'study_type' => 'FP'
            ],
            [
                'name' => 'Desarrollo de Aplicaciones Multiplataforma',
                'description' => 'DAM',
                'training_area_id' => 1,
                'center_id' => 1,
                'code' => 'DAM',
                'study_type' => 'FP'
            ],
        ];

        Course::insert($courses);
    }
}
