<?php

namespace Database\Seeders\Legacy;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class LegacyRolesSeeder extends Seeder
{
    public function run(): void
    {
        /** Legacy Roles */
        $roles = [
            [
                'id' => 1,
                'name' => 'admin',
                'description' => 'Administrador del sistema',
            ],
            [
                'id' => 2,
                'name' => 'teacher',
                'description' => 'Profesor / Docente',
            ],
            [
                'id' => 3,
                'name' => 'student',
                'description' => 'Alumno',
            ],
        ];

        foreach ($roles as $role) {
            DB::table('legacy_roles')->updateOrInsert(
                ['id' => $role['id']],
                [
                    'name' => $role['name'],
                    'description' => $role['description'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}
