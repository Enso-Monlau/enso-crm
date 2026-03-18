<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Province; 

class ProvinceSeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 20 provincias. 
        // Su factoría se encargará de asignarles un país existente.
        Province::factory(20)->create();
    }
}