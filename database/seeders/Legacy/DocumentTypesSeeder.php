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
            ['name' => 'DNI', 'code' => 'DNI'],
            ['name' => 'NIE', 'code' => 'NIE'],
            ['name' => 'Pasaporte', 'code' => 'PASSPORT'],
            ['name' => 'Permiso de residencia', 'code' => 'RESIDENCE'],
        ];

        foreach ($types as $type) {
            DocumentType::firstOrCreate(
                ['code' => $type['code']],
                ['name' => $type['name']],
            );
        }
    }
}
