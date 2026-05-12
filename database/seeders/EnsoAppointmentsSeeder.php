<?php

namespace Database\Seeders;

use DB;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnsoAppointmentsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $appointments = [
            [
                'title' => 'Reunión con la familia Pérez',
                'start_time' => '2026-05-08 11:00:00',
                'end_time' => '2026-05-08 11:10:00',
                'outlook_event_id' => '',
            ],
            [
                'title' => 'Reunión con la familia López',
                'start_time' => '2026-05-26 11:00:00',
                'end_time' => '2026-05-26 11:10:00',
                'outlook_event_id' => '',
            ],
        ];

        foreach ($appointments as $appointment) {
            DB::table("enso_appointments")->updateOrInsert(
                array_merge($appointment, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
