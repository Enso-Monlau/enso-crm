<?php

namespace Database\Seeders;

use App\Models\EnsoAppointment;
use App\Models\EnsoUser;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnsoApptUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $appointments = EnsoAppointment::all();
        $users = EnsoUser::limit(10)->get();

        if ($appointments->isEmpty() || $users->isEmpty()) {
            $this->command->info('No hay citas o usuarios para asignar.');
            return;
        }

        foreach ($appointments as $appointment) {
            $randomUsers = $users->random(2)->pluck('id');
            foreach ($randomUsers as $userId) {
                \DB::table('enso_appt_user')->updateOrInsert(
                    [
                        'appt_id' => $appointment->id,
                        'user_id' => $userId,
                    ]
                );
            }
        }
    }
}
