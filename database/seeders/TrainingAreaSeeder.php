<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\TrainingArea; 

class TrainingAreaSeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 5 áreas formativas
        TrainingArea::factory(5)->create();
    }
}