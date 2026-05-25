<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoSopTrackingSeeder extends Seeder
{
    public function run(): void
    {
        $studentId = DB::table('enso_users')->where('email', 'student@enso.local')->value('id');
        $sopId     = DB::table('enso_users')->where('email', 'sop@enso.local')->value('id');

        if (!$studentId) {
            $this->command->warn('No se encontró student@enso.local, se omite SOP Tracking base.');
            return;
        }

        $entries = [
            [
                'tracking_date' => '2025-09-15',
                'notes'         => 'Primera sesión de evaluación inicial del curso. El alumno muestra buena predisposición pero presenta dificultades de atención sostenida en actividades cronometradas.',
            ],
            [
                'tracking_date' => '2025-10-10',
                'notes'         => 'Seguimiento quinzenal. Ha mejorado la concentración en los juegos visuales. Se recomienda continuar con la colección de atención y reforzar las actividades de memoria de trabajo.',
            ],
        ];

        foreach ($entries as $entry) {
            DB::table('enso_sop_tracking')->updateOrInsert(
                ['student_id' => $studentId, 'tracking_date' => $entry['tracking_date']],
                array_merge($entry, [
                    'student_id' => $studentId,
                    'author_id'  => $sopId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }
}
