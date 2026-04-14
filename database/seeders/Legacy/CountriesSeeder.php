<?php

namespace Database\Seeders\Legacy;

use App\Models\Country;
use Illuminate\Database\Seeder;

class CountriesSeeder extends Seeder
{
    public function run(): void
    {
        /** Countries */
        Country::firstOrCreate([
            'name' => 'España',
            'iso_code' => 'ES',
        ]);
    }
}
