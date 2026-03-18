<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoRecipientType; 

class EnsoRecipientTypeSeeder extends Seeder
{
    public function run(): void
    {
        EnsoRecipientType::factory(3)->create();
    }
}