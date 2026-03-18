<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\EnsoMessage;

class EnsoMessageSeeder extends Seeder
{
    public function run(): void
    {
        // Le decimos: "Usa la factoría para crear 200 mensajes"
        EnsoMessage::factory(200)->create();
    }
}