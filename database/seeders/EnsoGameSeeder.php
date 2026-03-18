<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoGame; 

class EnsoGameSeeder extends Seeder
{
    public function run(): void
    {
        EnsoGame::factory(10)->create(); // Creamos 10 juegos
    }
}