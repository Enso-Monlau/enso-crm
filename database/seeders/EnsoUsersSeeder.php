<?php

namespace Database\Seeders;

use App\Models\EnsoGroup;
use App\Models\EnsoUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class EnsoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            ['email' => 'admin@enso.local',   'name' => 'Admin',    'role' => 'admin'],
            ['email' => 'sop@enso.local',      'name' => 'SOP',      'role' => 'sop'],
            ['email' => 'teacher@enso.local',  'name' => 'Teacher',  'role' => 'teacher'],
            ['email' => 'student@enso.local',  'name' => 'Student',  'role' => 'student'],
            ['email' => 'tutor@enso.local',    'name' => 'Familiar', 'role' => 'family'],
        ];

        // Preload system groups indexed by role slug
        $systemGroups = EnsoGroup::system()
            ->with('roleAssignation.role')
            ->get()
            ->keyBy(fn ($g) => $g->roleAssignation?->role?->name);

        foreach ($users as $data) {
            $user = EnsoUser::firstOrCreate(
                ['email' => $data['email']],
                [
                    'source'   => 'local',
                    'name'     => $data['name'],
                    'password' => Hash::make('password'),
                    'status'   => 'active',
                ]
            );

            $group = $systemGroups[$data['role']] ?? null;
            if ($group && !$user->ensoGroups()->where('group_id', $group->id)->exists()) {
                DB::table('enso_users_groups')->updateOrInsert(
                    ['user_id' => $user->id, 'group_id' => $group->id],
                    ['created_at' => now(), 'updated_at' => now()]
                );
            }
        }
    }
}
