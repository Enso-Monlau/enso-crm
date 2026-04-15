<?php

namespace Database\Seeders\Legacy;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UsersSeeder extends Seeder
{
    public function run(): void
    {
        /** Users */
        $users = [
            [
                'password' => Hash::make('password'),
                'status' => 'active',
                'locale' => 'es',
                'identifier' => 'A001',
                'alexia_guid_persona' => Str::uuid(),
            ],
            [
                'password' => Hash::make('password'),
                'status' => 'active',
                'locale' => 'es',
                'identifier' => 'A002',
                'alexia_guid_persona' => Str::uuid(),
            ],
            [
                'password' => Hash::make('password'),
                'status' => 'active',
                'locale' => 'es',
                'identifier' => 'A003',
                'alexia_guid_persona' => Str::uuid(),
            ],
            [
                'password' => Hash::make('password'),
                'status' => 'active',
                'locale' => 'ca',
                'identifier' => 'A004',
                'alexia_guid_persona' => Str::uuid(),
            ],
            [
                'password' => Hash::make('password'),
                'status' => 'active',
                'locale' => 'ca',
                'identifier' => 'A005',
                'alexia_guid_persona' => Str::uuid(),
            ],
        ];

        foreach ($users as $u) {
            User::firstOrCreate(
                ['identifier' => $u['identifier']],
                [
                    'password' => $u['password'],
                    'status' => $u['status'],
                    'locale' => $u['locale'],
                    'alexia_guid_persona' => $u['alexia_guid_persona'],
                ]
            );
        }
    }
}
