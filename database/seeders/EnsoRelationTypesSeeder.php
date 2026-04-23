<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoRelationTypesSeeder extends Seeder
{
    public function run(): void
    {
        $types = ['Guardian', 'Parent', 'Foster Parent', 'Legal Guardian', 'Other'];

        foreach ($types as $type) {
            DB::table('enso_relation_types')->insertOrIgnore(['type' => $type]);
        }
    }
}
