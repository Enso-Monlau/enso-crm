<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Course; 

class CourseSeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 10 cursos.
        Course::factory(10)->create();
    }
}