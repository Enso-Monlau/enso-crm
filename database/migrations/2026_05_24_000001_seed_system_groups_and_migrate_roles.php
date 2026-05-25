<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Ensure columns exist for databases that ran the original create migrations already
        DB::statement('ALTER TABLE enso_groups ADD COLUMN IF NOT EXISTS is_system boolean DEFAULT false');
        DB::statement("ALTER TABLE enso_groups ADD COLUMN IF NOT EXISTS type VARCHAR(20) NULL");
        DB::statement("ALTER TABLE enso_users_groups ADD COLUMN IF NOT EXISTS source VARCHAR(10) NOT NULL DEFAULT 'direct'");

        $systemGroups = [
            ['name' => 'Admins',   'role' => 'admin'],
            ['name' => 'Docentes', 'role' => 'teacher'],
            ['name' => 'SOP',      'role' => 'sop'],
            ['name' => 'Alumnos',  'role' => 'student'],
            ['name' => 'Familias', 'role' => 'family'],
        ];

        foreach ($systemGroups as $item) {
            $roleId = DB::table('enso_roles')->where('name', $item['role'])->value('id');
            if (!$roleId) continue;

            // Create system group if not already present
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

            // Link system group to role (one role per group)
            $exists = DB::table('enso_roles_group_assignations')
                ->where('enso_group_id', $groupId)
                ->exists();

            if (!$exists) {
                DB::table('enso_roles_group_assignations')->insert([
                    'enso_group_id' => $groupId,
                    'role_id'       => $roleId,
                    'created_at'    => now(),
                    'updated_at'    => now(),
                ]);
            }

            // Migrate existing direct role assignments → system group memberships
            $userIds = DB::table('enso_roles_assignations')
                ->where('role_id', $roleId)
                ->pluck('enso_user_id')
                ->unique()
                ->toArray();

            foreach ($userIds as $userId) {
                $alreadyMember = DB::table('enso_users_groups')
                    ->where('user_id', $userId)
                    ->where('group_id', $groupId)
                    ->exists();

                if (!$alreadyMember) {
                    DB::table('enso_users_groups')->insert([
                        'user_id'    => $userId,
                        'group_id'   => $groupId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        DB::table('enso_groups')->where('is_system', true)->delete();
    }
};
