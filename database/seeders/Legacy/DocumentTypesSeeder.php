<?php

namespace Database\Seeders\Legacy;

use App\Models\DocumentType;
use Illuminate\Database\Seeder;

class DocumentTypesSeeder extends Seeder
{
    public function run(): void
    {
        /** Document Types */
        $types = [
            ['name' => 'DNI', 'abbreviation' => 'DNI'],
            ['name' => 'NIE', 'abbreviation' => 'NIE'],
            ['name' => 'Pasaporte', 'abbreviation' => 'PASSPORT'],
            ['name' => 'Permiso de residencia', 'abbreviation' => 'RESIDENCE'],
        ];

        foreach ($types as $type) {
            DocumentType::firstOrCreate(
                ['abbreviation' => $type['abbreviation']],
                ['name' => $type['name']],
            );
        }
    }
}
