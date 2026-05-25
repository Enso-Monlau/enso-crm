<?php

namespace Database\Seeders;

use App\Models\EnsoAppointment;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoApptUserSeeder extends Seeder
{
    public function run(): void
    {
        $appointments = EnsoAppointment::all();

        if ($appointments->isEmpty()) {
            $this->command->info('No hay citas para asignar asistentes.');
            return;
        }

        foreach ($appointments as $appt) {
            // Add the directly linked student and SOP as attendees
            foreach (array_filter([$appt->student_id, $appt->sop_id]) as $userId) {
                DB::table('enso_appt_user')->updateOrInsert(
                    ['appt_id' => $appt->id, 'user_id' => $userId]
                );
            }

            // For approved appointments with a student, also add their family member if linked
            if ($appt->student_id) {
                $familyId = DB::table('enso_family_student')
                    ->where('student_id', $appt->student_id)
                    ->value('family_id');

                if ($familyId) {
                    DB::table('enso_appt_user')->updateOrInsert(
                        ['appt_id' => $appt->id, 'user_id' => $familyId]
                    );
                }
            }
        }
    }
}
