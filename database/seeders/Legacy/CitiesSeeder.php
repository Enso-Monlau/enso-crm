<?php

namespace Database\Seeders\Legacy;

use App\Models\City;
use App\Models\Province;
use Illuminate\Database\Seeder;

class CitiesSeeder extends Seeder
{
    public function run(): void
    {
        /** Province */
        $barcelona = Province::where('name', 'Barcelona')->first();

        /** Cities */
        $cities = [
            ['name' => 'Sant Adria de Besos', 'province_id' => $barcelona->id],
            ['name' => 'Sant Andreu de la Barca', 'province_id' => $barcelona->id],
            ['name' => 'Barcelona', 'province_id' => $barcelona->id],
            ['name' => 'Gava', 'province_id' => $barcelona->id],
            ['name' => 'Granollers', 'province_id' => $barcelona->id],
        ];

        foreach ($cities as $city) {
            City::firstOrCreate([
                'name' => $city['name'],
                'province_id' => $city['province_id'],
            ]);
        }
    }
}
