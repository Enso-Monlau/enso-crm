<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Center; 

class CenterSeeder extends Seeder
{
    public function run(): void
    {
        // Creamos 3 centros educativos
        Center::factory(3)->create();
    }
}