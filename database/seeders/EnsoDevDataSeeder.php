<?php

namespace Database\Seeders;

use App\Models\EnsoGroup;
use App\Models\EnsoSopTracking;
use App\Models\EnsoUser;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Datos de desarrollo para probar vistas, controladores y relaciones.
 * Idempotente: se puede ejecutar varias veces sin duplicar datos.
 *
 * Ejecutar: php artisan db:seed --class=EnsoDevDataSeeder
 */
class EnsoDevDataSeeder extends Seeder
{
    public function run(): void
    {
        // ── 1. Grupos de sistema indexados por rol ────────────────────────────
        $systemGroups = EnsoGroup::system()
            ->with('roleAssignation.role')
            ->get()
            ->keyBy(fn ($g) => $g->roleAssignation?->role?->name);

        // ── 2. Tipos de relación familiar ─────────────────────────────────────
        $parentTypeId = DB::table('enso_relation_types')
            ->where('type', 'Parent')->value('id');

        // ── 3. Usuarios ───────────────────────────────────────────────────────
        $usersData = [
            // SOPs
            ['email' => 'sop@enso.local',   'name' => 'Laura',   'last_name_1' => 'Fernández', 'role' => 'sop'],
            ['email' => 'sop2@enso.local',  'name' => 'María',   'last_name_1' => 'García',    'role' => 'sop'],

            // Teachers
            ['email' => 'teacher@enso.local',  'name' => 'Joan',   'last_name_1' => 'Martínez', 'role' => 'teacher'],
            ['email' => 'teacher2@enso.local', 'name' => 'Carla',  'last_name_1' => 'Puig',     'role' => 'teacher'],
            ['email' => 'teacher3@enso.local', 'name' => 'Miquel', 'last_name_1' => 'Soler',    'role' => 'teacher'],

            // Students
            ['email' => 'student@enso.local',   'name' => 'Àlex',    'last_name_1' => 'Roca',     'role' => 'student'],
            ['email' => 'student2@enso.local',  'name' => 'Neus',    'last_name_1' => 'Vidal',    'role' => 'student'],
            ['email' => 'student3@enso.local',  'name' => 'Pau',     'last_name_1' => 'Serra',    'role' => 'student'],
            ['email' => 'student4@enso.local',  'name' => 'Clàudia', 'last_name_1' => 'Torres',   'role' => 'student'],
            ['email' => 'student5@enso.local',  'name' => 'Marc',    'last_name_1' => 'López',    'role' => 'student'],
            ['email' => 'student6@enso.local',  'name' => 'Sara',    'last_name_1' => 'Mas',      'role' => 'student'],
            ['email' => 'student7@enso.local',  'name' => 'Oriol',   'last_name_1' => 'Bosch',    'role' => 'student'],
            ['email' => 'student8@enso.local',  'name' => 'Júlia',   'last_name_1' => 'Camps',    'role' => 'student'],
            ['email' => 'student9@enso.local',  'name' => 'Arnau',   'last_name_1' => 'Gómez',    'role' => 'student'],
            ['email' => 'student10@enso.local', 'name' => 'Marina',  'last_name_1' => 'Domínguez','role' => 'student'],

            // Familiares legales
            ['email' => 'tutor@enso.local',  'name' => 'Rosa',    'last_name_1' => 'Roca',   'role' => 'family'],
            ['email' => 'tutor2@enso.local', 'name' => 'Jordi',   'last_name_1' => 'Vidal',  'role' => 'family'],
            ['email' => 'tutor3@enso.local', 'name' => 'Anna',    'last_name_1' => 'Serra',  'role' => 'family'],
        ];

        $users = [];
        foreach ($usersData as $data) {
            $user = EnsoUser::firstOrCreate(
                ['email' => $data['email']],
                [
                    'source'      => 'local',
                    'name'        => $data['name'],
                    'last_name_1' => $data['last_name_1'],
                    'password'    => Hash::make('password'),
                    'status'      => 'active',
                ]
            );

            // Actualizar nombre/apellido si el usuario ya existía sin ellos
            if (!$user->name || !$user->last_name_1) {
                $user->update([
                    'name'        => $data['name'],
                    'last_name_1' => $data['last_name_1'],
                ]);
            }

            // Añadir al grupo de sistema correspondiente si aún no está
            $sysGroup = $systemGroups[$data['role']] ?? null;
            if ($sysGroup) {
                DB::table('enso_users_groups')->updateOrInsert(
                    ['user_id' => $user->id, 'group_id' => $sysGroup->id],
                    ['created_at' => now(), 'updated_at' => now()]
                );
            }

            $users[$data['email']] = $user;
        }

        // ── 4. Grupos ─────────────────────────────────────────────────────────
        $groupsData = [
            [
                'name'        => '1r ESO A',
                'description' => 'Primer curs d\'ESO, grup A',
                'teachers'    => ['teacher@enso.local', 'sop@enso.local'],
                'students'    => ['student@enso.local', 'student2@enso.local', 'student3@enso.local', 'student4@enso.local'],
            ],
            [
                'name'        => '2n ESO B',
                'description' => 'Segon curs d\'ESO, grup B',
                'teachers'    => ['teacher2@enso.local', 'sop@enso.local'],
                'students'    => ['student5@enso.local', 'student6@enso.local', 'student7@enso.local'],
            ],
            [
                'name'        => '1r FP DAW',
                'description' => 'Primer curs de DAW (Desenvolupament d\'Aplicacions Web)',
                'teachers'    => ['teacher@enso.local', 'sop2@enso.local'],
                'students'    => ['student8@enso.local', 'student9@enso.local', 'student10@enso.local'],
            ],
            [
                'name'        => 'Seguiment SOP',
                'description' => 'Grup transversal d\'alumnes amb seguiment psicològic actiu',
                'teachers'    => ['sop@enso.local', 'sop2@enso.local'],
                'students'    => ['student2@enso.local', 'student5@enso.local', 'student8@enso.local'],
            ],
            [
                'name'        => 'Reforç Matemàtiques',
                'description' => 'Grup de reforç en matemàtiques',
                'teachers'    => ['teacher3@enso.local'],
                'students'    => ['student3@enso.local', 'student6@enso.local', 'student9@enso.local'],
            ],
        ];

        foreach ($groupsData as $gData) {
            $group = EnsoGroup::firstOrCreate(
                ['name' => $gData['name']],
                ['description' => $gData['description']]
            );

            // Teachers del grupo (pivot enso_group_teachers)
            foreach ($gData['teachers'] as $teacherEmail) {
                $teacher = $users[$teacherEmail] ?? null;
                if ($teacher) {
                    DB::table('enso_group_teachers')->updateOrInsert(
                        ['group_id' => $group->id, 'teacher_id' => $teacher->id],
                        ['created_at' => now(), 'updated_at' => now()]
                    );
                }
            }

            // Alumnos del grupo (pivot enso_users_groups)
            foreach ($gData['students'] as $studentEmail) {
                $student = $users[$studentEmail] ?? null;
                if ($student) {
                    DB::table('enso_users_groups')->updateOrInsert(
                        ['user_id' => $student->id, 'group_id' => $group->id],
                        ['created_at' => now(), 'updated_at' => now()]
                    );
                }
            }
        }

        // ── 5. Relaciones familiar–alumno ──────────────────────────────────────
        if ($parentTypeId) {
            $familyStudentRelations = [
                ['family' => 'tutor@enso.local',  'student' => 'student@enso.local'],
                ['family' => 'tutor2@enso.local', 'student' => 'student2@enso.local'],
                ['family' => 'tutor3@enso.local', 'student' => 'student3@enso.local'],
                ['family' => 'tutor3@enso.local', 'student' => 'student4@enso.local'],
                ['family' => 'tutor@enso.local',  'student' => 'student5@enso.local'],
            ];

            foreach ($familyStudentRelations as $rel) {
                $family  = $users[$rel['family']]  ?? null;
                $student = $users[$rel['student']] ?? null;
                if ($family && $student) {
                    DB::table('enso_family_student')->updateOrInsert(
                        ['family_id' => $family->id, 'student_id' => $student->id],
                        [
                            'relationship_type_id' => $parentTypeId,
                            'created_at'           => now(),
                            'updated_at'           => now(),
                        ]
                    );
                }
            }
        }

        // ── 6. Entradas SOP Tracking ───────────────────────────────────────────
        $trackingEntries = [
            ['student' => 'student@enso.local',  'date' => '2025-02-10', 'notes' => 'Primera sessió d\'avaluació inicial. L\'alumne mostra bona predisposició però té dificultats d\'atenció sostenuda.'],
            ['student' => 'student@enso.local',  'date' => '2025-03-05', 'notes' => 'Seguiment quinzenal. Ha millorat la concentració en jocs visuals. Es recomana continuar amb la col·lecció d\'atenció.'],
            ['student' => 'student2@enso.local', 'date' => '2025-02-15', 'notes' => 'L\'alumna presenta senyals d\'ansietat davant les activitats cronometrades. Es proposa ajustar els temps mínims.'],
            ['student' => 'student2@enso.local', 'date' => '2025-03-20', 'notes' => 'Millora notable en el control de l\'ansietat. Ha completat 3 col·leccions sense incidents. Família informa de millora en el son.'],
            ['student' => 'student3@enso.local', 'date' => '2025-03-01', 'notes' => 'Derivació des de tutoria. L\'alumne va tenir una discussió amb un company. Es treballa la gestió emocional.'],
            ['student' => 'student5@enso.local', 'date' => '2025-01-20', 'notes' => 'Seguiment mensual. Resultats de jocs estables. La família ha sol·licitat reunió per parlar del rendiment.'],
            ['student' => 'student5@enso.local', 'date' => '2025-02-25', 'notes' => 'Reunió amb la família realitzada. S\'acorda intensificar el seguiment a quinzenal.'],
            ['student' => 'student8@enso.local', 'date' => '2025-03-10', 'notes' => 'Primera presa de contacte. Alumna nova al grup de seguiment. Perfil inicial: bona memòria de treball, dèficit en funcions executives.'],
        ];

        $sopUser = $users['sop@enso.local'] ?? null;

        foreach ($trackingEntries as $entry) {
            $student = $users[$entry['student']] ?? null;
            if (!$student) continue;

            EnsoSopTracking::firstOrCreate(
                [
                    'student_id'    => $student->id,
                    'tracking_date' => $entry['date'],
                ],
                [
                    'notes'     => $entry['notes'],
                    'author_id' => $sopUser?->id,
                ]
            );
        }

        // ── 7. Colecciones → grupos ───────────────────────────────────────────────
        $collectionGroupMap = [
            'Colección Abril 2026'         => ['1r ESO A', '2n ESO B'],
            'Colección Evaluación Inicial' => ['1r FP DAW', '2n ESO B'],
        ];

        foreach ($collectionGroupMap as $collectionName => $groupNames) {
            $collection = DB::table('enso_collections')->where('name', $collectionName)->first();
            if (!$collection) continue;

            foreach ($groupNames as $groupName) {
                $group = DB::table('enso_groups')->where('name', $groupName)->first();
                if (!$group) continue;

                DB::table('enso_collections_groups')->updateOrInsert(
                    ['collection_id' => $collection->id, 'group_id' => $group->id],
                    ['created_at' => now(), 'updated_at' => now()]
                );
            }
        }

        // ── 8. Moods de los últimos 7 días ────────────────────────────────────
        $moodSchedule = [
            // email                  => moods: del día más antiguo al más reciente
            'student@enso.local'   => ['good',    'good',    'great',   'good',    'regular', 'good',    'good'],
            'student2@enso.local'  => ['regular', 'bad',     'regular', 'good',    'regular', 'regular', 'good'],
            'student3@enso.local'  => ['good',    'regular', 'good',    'good',    'great',   'good',    'great'],
            'student5@enso.local'  => ['bad',     'bad',     'regular', 'regular', 'good',    'regular', 'good'],
            'student8@enso.local'  => ['regular', 'good',    'good',    'regular', 'good',    'good',    'great'],
        ];

        foreach ($moodSchedule as $email => $moods) {
            $student = $users[$email] ?? null;
            if (!$student) continue;

            foreach ($moods as $i => $mood) {
                $date = now()->subDays(6 - $i)->toDateString();
                DB::table('enso_student_moods')->updateOrInsert(
                    ['student_id' => $student->id, 'date' => $date],
                    ['mood' => $mood, 'created_at' => now(), 'updated_at' => now()]
                );
            }
        }

        // ── 9. Support request de ejemplo ────────────────────────────────────
        $student2 = $users['student2@enso.local'] ?? null;
        $sop1     = $users['sop@enso.local']      ?? null;

        if ($student2 && $sop1) {
            DB::table('enso_support_requests')->updateOrInsert(
                ['student_id' => $student2->id, 'requested_by' => 'student'],
                [
                    'sop_id'     => $sop1->id,
                    'status'     => 'approved',
                    'created_at' => now()->subDays(3),
                    'updated_at' => now()->subDays(3),
                ]
            );
        }

        // ── 10. Derivaciones SOP (enso_sop_referrals) ────────────────────────
        $teacher1 = $users['teacher@enso.local']  ?? null;
        $teacher2 = $users['teacher2@enso.local'] ?? null;
        $student3 = $users['student3@enso.local'] ?? null;
        $student5 = $users['student5@enso.local'] ?? null;

        $referrals = [
            [
                'teacher'  => $teacher1,
                'student'  => $student3,
                'type'     => 'general',
                'urgency'  => 'normal',
                'reason'   => 'L\'alumne ha tingut diverses discussions amb companys de classe. Es recomana seguiment psicològic per treballar la gestió emocional.',
                'status'   => 'pending',
                'days_ago' => 5,
            ],
            [
                'teacher'  => $teacher2,
                'student'  => $student5,
                'type'     => 'appointment',
                'urgency'  => 'high',
                'reason'   => 'Baixada sobtada del rendiment acadèmic les últimes setmanes. La família ha expressat preocupació. Cal entrevista urgent.',
                'status'   => 'resolved',
                'days_ago' => 12,
            ],
        ];

        foreach ($referrals as $ref) {
            if (!$ref['teacher'] || !$ref['student']) continue;
            DB::table('enso_sop_referrals')->updateOrInsert(
                ['teacher_id' => $ref['teacher']->id, 'student_id' => $ref['student']->id],
                [
                    'type'       => $ref['type'],
                    'urgency'    => $ref['urgency'],
                    'reason'     => $ref['reason'],
                    'status'     => $ref['status'],
                    'created_at' => now()->subDays($ref['days_ago']),
                    'updated_at' => now()->subDays($ref['days_ago']),
                ]
            );
        }

        $this->command->info('✔ EnsoDevDataSeeder completado:');
        $this->command->info("  · " . \count($usersData)       . " usuarios (SOPs, teachers, students, familiares)");
        $this->command->info("  · " . \count($groupsData)       . " grupos con teachers y alumnos asignados");
        $this->command->info("  · 5 relaciones familiar–alumno");
        $this->command->info("  · " . \count($trackingEntries)  . " entradas de SOP Tracking");
        $this->command->info("  · " . \count($collectionGroupMap) . " colecciones asignadas a grupos");
        $this->command->info("  · " . \count($moodSchedule)     . " alumnos con moods de los últimos 7 días");
        $this->command->info("  · " . \count($referrals)         . " derivaciones SOP (enso_sop_referrals)");
        $this->command->info('  · Contraseña de todos los usuarios: password');
    }
}
