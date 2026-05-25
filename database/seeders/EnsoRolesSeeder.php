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
            ['id' => 2, 'name' => 'sop',     'description' => 'Equipo de orientación'],
            ['id' => 3, 'name' => 'teacher', 'description' => 'Docente'],
            ['id' => 4, 'name' => 'student', 'description' => 'Alumno'],
            ['id' => 5, 'name' => 'family',  'description' => 'Familiar legal'],
        ];

        foreach ($roles as $role) {
            DB::table('enso_roles')->updateOrInsert(
                ['id' => $role['id']],
                [...$role, 'created_at' => now(), 'updated_at' => now()]
            );
        }

        // System groups are infrastructure tied to roles — seed them here so
        // they exist before any user seeder runs, regardless of migration order.
        $systemGroups = [
            ['name' => 'Admins',   'role_name' => 'admin'],
            ['name' => 'Docentes', 'role_name' => 'teacher'],
            ['name' => 'SOP',      'role_name' => 'sop'],
            ['name' => 'Alumnos',  'role_name' => 'student'],
            ['name' => 'Familias', 'role_name' => 'family'],
        ];

        foreach ($systemGroups as $item) {
            $roleId = DB::table('enso_roles')->where('name', $item['role_name'])->value('id');
            if (!$roleId) continue;

            // Ensure is_system column exists (may not if create migration was run before this column was added)
            DB::statement('ALTER TABLE enso_groups ADD COLUMN IF NOT EXISTS is_system boolean DEFAULT false');

            $groupId = DB::table('enso_groups')
                ->where('is_system', true)
                ->where('name', $item['name'])
                ->value('id');

            if (!$groupId) {
                $groupId = DB::table('enso_groups')->insertGetId([
                    'name'       => $item['name'],
                    'is_system'  => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            $linked = DB::table('enso_roles_group_assignations')
                ->where('enso_group_id', $groupId)
                ->exists();

            if (!$linked) {
                DB::table('enso_roles_group_assignations')->insert([
                    'enso_group_id' => $groupId,
                    'role_id'       => $roleId,
                    'created_at'    => now(),
                    'updated_at'    => now(),
                ]);
            }
        }
    }
}
