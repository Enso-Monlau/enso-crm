<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoTag; 

class EnsoTagSeeder extends Seeder
{
    public function run(): void
    {
        EnsoTag::factory(15)->create(); // Creamos 15 etiquetas
    }
}