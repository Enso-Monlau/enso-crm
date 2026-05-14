<?php

namespace Database\Seeders;

use App\Models\EnsoRoleAssignation;
use App\Models\EnsoUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class EnsoUsersSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            ['email' => 'admin@enso.local',   'name' => 'Admin',   'role_id' => 1],
            ['email' => 'sop@enso.local',     'name' => 'SOP',     'role_id' => 2],
            ['email' => 'teacher@enso.local', 'name' => 'Teacher', 'role_id' => 3],
            ['email' => 'student@enso.local', 'name' => 'Student', 'role_id' => 4],
            ['email' => 'tutor@enso.local',   'name' => 'Tutor',   'role_id' => 5],
        ];

        foreach ($users as $data) {
            $user = EnsoUser::firstOrCreate(
                ['email' => $data['email']],
                [
                    'source'   => 'local',
                    'name'     => $data['name'],
                    'password' => Hash::make('password'),
                    'status'=> 'active',
                ]
            );

            EnsoRoleAssignation::firstOrCreate([
                'enso_user_id' => $user->id,
                'role_id'      => $data['role_id'],
            ]);
        }
    }
}
