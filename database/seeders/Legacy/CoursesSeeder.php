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

        foreach ($courses as $course) {
            Course::firstOrCreate([
                'name' => $course['name'],
                'description' => $course['description'],
                'training_area_id' => $course['training_area_id'],
                'center_id' => $course['center_id'],
                'code' => $course['code'],
                'study_type' => $course['study_type'],
            ]);
        }
    }
}
