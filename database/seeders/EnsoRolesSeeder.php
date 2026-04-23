<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoRolesSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            ['id' => 1, 'name' => 'admin',   'description' => 'Administrador del sistema'],
            ['id' => 2, 'name' => 'sop',     'description' => 'Equipo de orientación / Psicólogas'],
            ['id' => 3, 'name' => 'teacher', 'description' => 'Docente / Tutor de clase'],
            ['id' => 4, 'name' => 'student', 'description' => 'Alumno'],
            ['id' => 5, 'name' => 'tutor',   'description' => 'Tutor legal'],
        ];

        foreach ($roles as $role) {
            DB::table('enso_roles')->updateOrInsert(
                ['id' => $role['id']],
                array_merge($role, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
