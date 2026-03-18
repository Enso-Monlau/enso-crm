<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Email; 

class EmailSeeder extends Seeder
{
    public function run(): void
    {
        // Generamos 50 correos electrónicos vinculados a usuarios.
        Email::factory(50)->create();
    }
}