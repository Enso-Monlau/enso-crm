<?php

namespace Database\Seeders;

use App\Models\EnsoGroup;
use App\Models\EnsoRoleAssignation;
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
        // ── 1. Roles ──────────────────────────────────────────────────────────
        $roles = DB::table('enso_roles')->pluck('id', 'name');
        // $roles['admin'] => 1, ['sop'] => 2, ['teacher'] => 3, etc.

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

            // Tutors legales
            ['email' => 'tutor@enso.local',  'name' => 'Rosa',    'last_name_1' => 'Roca',   'role' => 'tutor'],
            ['email' => 'tutor2@enso.local', 'name' => 'Jordi',   'last_name_1' => 'Vidal',  'role' => 'tutor'],
            ['email' => 'tutor3@enso.local', 'name' => 'Anna',    'last_name_1' => 'Serra',  'role' => 'tutor'],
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

            // Asignar rol si no tiene ninguno
            $roleId = $roles[$data['role']] ?? null;
            if ($roleId && !EnsoRoleAssignation::where('enso_user_id', $user->id)->exists()) {
                EnsoRoleAssignation::create([
                    'role_id'      => $roleId,
                    'enso_user_id' => $user->id,
                ]);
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

        // ── 5. Relaciones tutor–alumno ─────────────────────────────────────────
        if ($parentTypeId) {
            $tutorStudentRelations = [
                ['tutor' => 'tutor@enso.local',  'student' => 'student@enso.local'],
                ['tutor' => 'tutor2@enso.local', 'student' => 'student2@enso.local'],
                ['tutor' => 'tutor3@enso.local', 'student' => 'student3@enso.local'],
                ['tutor' => 'tutor3@enso.local', 'student' => 'student4@enso.local'],
                ['tutor' => 'tutor@enso.local',  'student' => 'student5@enso.local'],
            ];

            foreach ($tutorStudentRelations as $rel) {
                $tutor   = $users[$rel['tutor']]   ?? null;
                $student = $users[$rel['student']] ?? null;
                if ($tutor && $student) {
                    DB::table('enso_tutor_student')->updateOrInsert(
                        ['tutor_id' => $tutor->id, 'student_id' => $student->id],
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

        foreach ($trackingEntries as $entry) {
            $student = $users[$entry['student']] ?? null;
            if (!$student) continue;

            EnsoSopTracking::firstOrCreate(
                [
                    'student_id'    => $student->id,
                    'tracking_date' => $entry['date'],
                ],
                ['notes' => $entry['notes']]
            );
        }

        $this->command->info('✔ EnsoDevDataSeeder completado:');
        $this->command->info("  · " . count($usersData)    . " usuarios (SOPs, teachers, students, tutors)");
        $this->command->info("  · " . count($groupsData)   . " grupos con teachers y alumnos asignados");
        $this->command->info("  · 5 relaciones tutor–alumno");
        $this->command->info("  · " . count($trackingEntries) . " entradas de SOP Tracking");
        $this->command->info('  · Contraseña de todos los usuarios: password');
    }
}
