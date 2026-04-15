<?php

namespace Database\Seeders\Legacy;

use App\Models\Center;
use Illuminate\Database\Seeder;

class CentersSeeder extends Seeder
{
    public function run(): void
    {
        /** Centers */
        Center::firstOrCreate([
            'name' => 'La Maquinista',
            'address' => 'Carrer de Caracas, 35, Sant Andreu, 08030 Barcelona',
            'cif' => 'A08728693',
            'center_code' => '08079092',
        ]);

        Center::firstOrCreate([
            'name' => 'La Sagrera',
            'address' => 'Carrer de Monlau, 6, Sant Andreu, 08027 Barcelona',
            'cif' => 'A08728693',
            'center_code' => '08037395',
        ]);
    }
}
