<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\City; 

class CitySeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 50 ciudades.
        City::factory(50)->create();
    }
}