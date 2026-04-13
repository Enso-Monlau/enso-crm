<?php

namespace Database\Seeders\Legacy;

use Illuminate\Database\Seeder;

class LegacySeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            LegacyRolesSeeder::class,
            DocumentTypesSeeder::class,

            CountriesSeeder::class,
            ProvincesSeeder::class,
            CitiesSeeder::class,
            
            CentersSeeder::class,
            TrainingAreasSeeder::class,
            CoursesSeeder::class,
            
            UsersSeeder::class,
            EmailsSeeder::class,
            UsersDataSeeder::class,
            UsersCoursesSeeder::class,
        ]);
    }
}
