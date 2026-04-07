<?php

namespace Database\Seeders;

use Database\Seeders\Legacy\LegacySeeder;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Seeding legacy tables
        $this->call(LegacySeeder::class);
    }
}
