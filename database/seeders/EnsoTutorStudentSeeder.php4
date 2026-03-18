<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoTutorStudent;

class EnsoTutorStudentSeeder extends Seeder
{
    public function run(): void
    {
        EnsoTutorStudent::factory(20)->create();
    }
}