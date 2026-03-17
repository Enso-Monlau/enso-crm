<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            // BLOQUE 1: Tablas independientes (Sin claves foráneas)
            CountrySeeder::class,
            TrainingAreaSeeder::class,
            CenterSeeder::class,
            DocumentTypeSeeder::class,
            RoleSeeder::class,
            EnsoRoleSeeder::class,
            EnsoGameSeeder::class,
            EnsoTagSeeder::class,
            UserSeeder::class,
            
            // BLOQUE 2: Tablas dependientes (Con claves foráneas)
            EnsoUserSeeder::class,
            EnsoMessageSeeder::class,
        ]);
    }
}