<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\EnsoUser;

class EnsoUserSeeder extends Seeder
{
    public function run(): void
    {
        // Le decimos: "Usa la factoría para crear 50 usuarios"
        EnsoUser::factory(50)->create();
    }
}