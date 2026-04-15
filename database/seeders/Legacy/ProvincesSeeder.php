<?php

namespace Database\Seeders\Legacy;

use App\Models\Country;
use App\Models\Province;
use Illuminate\Database\Seeder;

class ProvincesSeeder extends Seeder
{
    public function run(): void
    {
        /** Country */
        $spain = Country::where('iso_code', 'ES')->first();

        /** Provinces */
        $provinces = [
            ['name' => 'Álava', 'country_id' => $spain->id],
            ['name' => 'Albacete', 'country_id' => $spain->id],
            ['name' => 'Alicante', 'country_id' => $spain->id],
            ['name' => 'Almería', 'country_id' => $spain->id],
            ['name' => 'Asturias', 'country_id' => $spain->id],
            ['name' => 'Ávila', 'country_id' => $spain->id],
            ['name' => 'Badajoz', 'country_id' => $spain->id],
            ['name' => 'Barcelona', 'country_id' => $spain->id],
            ['name' => 'Burgos', 'country_id' => $spain->id],
            ['name' => 'Cáceres', 'country_id' => $spain->id],
            ['name' => 'Cádiz', 'country_id' => $spain->id],
            ['name' => 'Cantabria', 'country_id' => $spain->id],
            ['name' => 'Castellón', 'country_id' => $spain->id],
            ['name' => 'Ciudad Real', 'country_id' => $spain->id],
            ['name' => 'Córdoba', 'country_id' => $spain->id],
            ['name' => 'Cuenca', 'country_id' => $spain->id],
            ['name' => 'Gerona', 'country_id' => $spain->id],
            ['name' => 'Granada', 'country_id' => $spain->id],
            ['name' => 'Guadalajara', 'country_id' => $spain->id],
            ['name' => 'Guipúzcoa', 'country_id' => $spain->id],
            ['name' => 'Huelva', 'country_id' => $spain->id],
            ['name' => 'Huesca', 'country_id' => $spain->id],
            ['name' => 'Islas Baleares', 'country_id' => $spain->id],
            ['name' => 'Jaén', 'country_id' => $spain->id],
            ['name' => 'La Coruña', 'country_id' => $spain->id],
            ['name' => 'La Rioja', 'country_id' => $spain->id],
            ['name' => 'Las Palmas', 'country_id' => $spain->id],
            ['name' => 'León', 'country_id' => $spain->id],
            ['name' => 'Lérida', 'country_id' => $spain->id],
            ['name' => 'Lugo', 'country_id' => $spain->id],
            ['name' => 'Madrid', 'country_id' => $spain->id],
            ['name' => 'Málaga', 'country_id' => $spain->id],
            ['name' => 'Murcia', 'country_id' => $spain->id],
            ['name' => 'Navarra', 'country_id' => $spain->id],
            ['name' => 'Orense', 'country_id' => $spain->id],
            ['name' => 'Palencia', 'country_id' => $spain->id],
            ['name' => 'Pontevedra', 'country_id' => $spain->id],
            ['name' => 'Salamanca', 'country_id' => $spain->id],
            ['name' => 'Santa Cruz de Tenerife', 'country_id' => $spain->id],
            ['name' => 'Segovia', 'country_id' => $spain->id],
            ['name' => 'Sevilla', 'country_id' => $spain->id],
            ['name' => 'Soria', 'country_id' => $spain->id],
            ['name' => 'Tarragona', 'country_id' => $spain->id],
            ['name' => 'Teruel', 'country_id' => $spain->id],
            ['name' => 'Toledo', 'country_id' => $spain->id],
            ['name' => 'Valencia', 'country_id' => $spain->id],
            ['name' => 'Valladolid', 'country_id' => $spain->id],
            ['name' => 'Vizcaya', 'country_id' => $spain->id],
            ['name' => 'Zamora', 'country_id' => $spain->id],
            ['name' => 'Zaragoza', 'country_id' => $spain->id],
        ];
        
        foreach ($provinces as $province) {
            Province::firstOrCreate([
                'name' => $province['name'],
                'country_id' => $province['country_id'],
            ]);
        }
    }
}
