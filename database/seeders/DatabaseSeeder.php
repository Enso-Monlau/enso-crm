<?php

namespace Database\Seeders;

use Database\Seeders\Legacy\LegacySeeder;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(LegacySeeder::class);
        $this->call(EnsoRolesSeeder::class);
        $this->call(EnsoSlugsSeeder::class);
        $this->call(EnsoUsersSeeder::class);
        $this->call(EnsoRelationTypesSeeder::class);
        $this->call(EnsoGameCategoriesSeeder::class);
        $this->call(EnsoGamesSeeder::class);
        $this->call(EnsoCollectionsSeeder::class);
        $this->call(EnsoCollectionsGamesSeeder::class);
        $this->call(EnsoSopTrackingSeeder::class);
        $this->call(EnsoGamesSessionsSeeder::class);
        $this->call(EnsoAppointmentsSeeder::class);
        $this->call(EnsoApptUserSeeder::class);
        $this->call(EnsoDevDataSeeder::class);
        $this->call(EnsoRichDataSeeder::class);
    }
}
