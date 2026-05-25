<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoAppointmentsSeeder extends Seeder
{
    public function run(): void
    {
        $sopId     = DB::table('enso_users')->where('email', 'sop@enso.local')->value('id');
        $studentId = DB::table('enso_users')->where('email', 'student@enso.local')->value('id');
        $familyId  = DB::table('enso_users')->where('email', 'tutor@enso.local')->value('id');

        $appointments = [
            [
                'title'           => 'Seguiment Àlex Roca',
                'observations'    => 'Reunió de seguiment trimestral. Revisar evolució en jocs d\'atenció i memòria.',
                'start_time'      => '2026-05-21 10:00:00',
                'end_time'        => '2026-05-21 10:30:00',
                'location'        => 'onsite',
                'outlook_event_id'=> null,
                'student_id'      => $studentId,
                'sop_id'          => $sopId,
                'status'          => 'approved',
            ],
            [
                'title'           => 'Reunió família Vidal',
                'observations'    => 'Reunió amb els familiars legals de Neus Vidal per parlar del seguiment psicològic.',
                'start_time'      => '2026-05-28 11:00:00',
                'end_time'        => '2026-05-28 11:30:00',
                'location'        => 'onsite',
                'outlook_event_id'=> null,
                'student_id'      => null,
                'sop_id'          => $sopId,
                'status'          => 'approved',
            ],
            [
                'title'           => 'Entrevista inicial Marc López',
                'observations'    => 'Primera entrevista de valoració amb Marc i la seva família.',
                'start_time'      => '2026-06-03 09:30:00',
                'end_time'        => '2026-06-03 10:00:00',
                'location'        => 'onsite',
                'outlook_event_id'=> null,
                'student_id'      => null,
                'sop_id'          => $sopId,
                'status'          => 'pending_family',
            ],
        ];

        foreach ($appointments as $appt) {
            DB::table('enso_appointments')->updateOrInsert(
                ['title' => $appt['title']],
                array_merge($appt, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
