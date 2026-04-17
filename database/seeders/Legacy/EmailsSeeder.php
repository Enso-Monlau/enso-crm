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
            'A001' => 'alizonros@campus.monlau.com',
            'A002' => 'eliapinmor@monlau.com',
            'A003' => 'janvizboi@monlaues.onmicrosoft.com',
            'A004' => 'pablogarrub@campus.monlau.com',
            'A005' => 'xaviermatlop@monlaues.onmicrosoft.com',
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
