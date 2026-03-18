<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Country; // Asegúrate de que el modelo se llama Country

class CountrySeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 10 países
        Country::factory(10)->create();
    }
}