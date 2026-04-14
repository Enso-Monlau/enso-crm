<?php

namespace Database\Seeders\Legacy;

use App\Models\User;
use App\Models\Email;
use Illuminate\Database\Seeder;

class EmailsSeeder extends Seeder
{
    public function run(): void
    {
        /** Emails */
        $emails = [
            'A001' => 'alison.ramirez@example.com',
            'A002' => 'laura.martinez@example.com',
            'A003' => 'carlos.perez@example.com',
            'A004' => 'marta.lopez@example.com',
            'A005' => 'jordi.sanchez@example.com',
        ];

        foreach ($emails as $identifier => $email) {
            $user = User::where('identifier', $identifier)->first();

            if ($user) {
                Email::firstOrCreate(
                    [
                        'email_hash' => hash('sha256', $email),
                    ],
                    [
                        'user_id' => $user->id,
                        'email' => $email,
                    ]
                );
            }
        }
    }
}
