<?php

namespace Database\Seeders;

use App\Models\EnsoSopTracking;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnsoSopTrackingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $data = [
            [
                'student_id' => 4,
                'tracking_date' => '2024-06-01',
                'notes' => 'El alumno ha mostrado un gran interés en las actividades propuestas y ha participado activamente en clase. Se recomienda seguir fomentando su participación y ofrecerle oportunidades para desarrollar sus habilidades sociales.',
            ],
            [
                'student_id' => 4,
                'tracking_date' => '2024-06-02',
                'notes' => 'El alumno ha tenido dificultades para adaptarse a las actividades grupales y ha mostrado cierta resistencia a participar. Se recomienda trabajar en su confianza y ofrecerle apoyo adicional para mejorar su integración social.',
            ],
        ];

        foreach ($data as $item) {
            \DB::table('enso_sop_tracking')->updateOrInsert(
                array_merge($item, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
