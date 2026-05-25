<?php

namespace Database\Seeders;

use App\Models\EnsoGroup;
use App\Models\EnsoUser;
use App\Models\User;
use App\Models\UserData;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Seeder de prueba para la lógica de edad/birthdate en flujos de MySpace y citas.
 *
 * Cubre los 9 casos de la matriz:
 *   (local | AD) × (menor | adulto | sin_birthdate) × (con_familiar | sin_familiar)
 *
 * No se registra en DatabaseSeeder — ejecutar directamente:
 *   php artisan db:seed --class=EnsoBirthdateTestSeeder
 *
 * Contraseña de todos los usuarios: password
 */
class EnsoBirthdateTestSeeder extends Seeder
{
    public function run(): void
    {
        $roles        = DB::table('enso_roles')->pluck('id', 'name');
        $parentTypeId = DB::table('enso_relation_types')->where('type', 'Parent')->value('id');

        // Campos de apoyo para users_data de usuarios AD (nullable si no existen)
        $cityId    = DB::table('cities')->where('name', 'Barcelona')->value('id');
        $docTypeId = DB::table('document_types')->where('abbreviation', 'DNI')->value('id');

        // ── Familiares de soporte para los casos que lo necesitan ────────────
        $familyA = $this->upsertLocalStudent(
            'test.tutor.a@enso.local', 'Familiar', 'Test-A', null, $roles['family']
        );
        $familyB = $this->upsertLocalStudent(
            'test.tutor.b@enso.local', 'Familiar', 'Test-B', null, $roles['family']
        );

        // ─────────────────────────────────────────────────────────────────────
        // CASO 1 — LOCAL · MENOR · CON FAMILIAR
        // Resultado esperado: flujo pending_family (solicitud crea support_request con status='pending_family')
        // ─────────────────────────────────────────────────────────────────────
        $c1 = $this->upsertLocalStudent(
            'test.local.minor.tutor@enso.local',
            'Local-Minor', 'ConFamiliar',
            now()->subYears(15)->toDateString(),
            $roles['student']
        );
        $this->linkFamily($c1, $familyA, $parentTypeId);

        // ─────────────────────────────────────────────────────────────────────
        // CASO 2 — LOCAL · MENOR · SIN FAMILIAR
        // Resultado esperado: 422 bloqueado — NoFamilyScreen en MySpace
        // ─────────────────────────────────────────────────────────────────────
        $this->upsertLocalStudent(
            'test.local.minor.notutor@enso.local',
            'Local-Minor', 'SinFamiliar',
            now()->subYears(15)->toDateString(),
            $roles['student']
        );

        // ─────────────────────────────────────────────────────────────────────
        // CASO 3 — LOCAL · ADULTO · CON FAMILIAR
        // Resultado esperado: flujo pending_family
        // ─────────────────────────────────────────────────────────────────────
        $c3 = $this->upsertLocalStudent(
            'test.local.adult.tutor@enso.local',
            'Local-Adult', 'ConFamiliar',
            now()->subYears(30)->toDateString(),
            $roles['student']
        );
        $this->linkFamily($c3, $familyB, $parentTypeId);

        // ─────────────────────────────────────────────────────────────────────
        // CASO 4 — LOCAL · ADULTO · SIN FAMILIAR
        // Resultado esperado: auto-aprobado (status='approved' directo, sin familiar)
        // ─────────────────────────────────────────────────────────────────────
        $this->upsertLocalStudent(
            'test.local.adult.notutor@enso.local',
            'Local-Adult', 'SinFamiliar',
            now()->subYears(30)->toDateString(),
            $roles['student']
        );

        // ─────────────────────────────────────────────────────────────────────
        // CASO 5 — LOCAL · SIN BIRTHDATE · CON FAMILIAR
        // Resultado esperado: NoBirthdateWarning en MySpace + flujo pending_family
        // ─────────────────────────────────────────────────────────────────────
        $c5 = $this->upsertLocalStudent(
            'test.local.nobd.tutor@enso.local',
            'Local-NoBD', 'ConFamiliar',
            null,
            $roles['student']
        );
        $this->linkFamily($c5, $familyA, $parentTypeId);

        // ─────────────────────────────────────────────────────────────────────
        // CASO 6 — LOCAL · SIN BIRTHDATE · SIN FAMILIAR
        // Resultado esperado: NoBirthdateWarning en MySpace + auto-aprobado
        // (isMinor()=null → no se bloquea; sin familiar → status='approved')
        // ─────────────────────────────────────────────────────────────────────
        $this->upsertLocalStudent(
            'test.local.nobd.notutor@enso.local',
            'Local-NoBD', 'SinFamiliar',
            null,
            $roles['student']
        );

        // ─────────────────────────────────────────────────────────────────────
        // CASO 7 — AD · MENOR · SIN FAMILIAR
        // Birthdate en users_data (sistema Monlau). isMinor()=true → 422 bloqueado
        // ─────────────────────────────────────────────────────────────────────
        $legacyMinor = $this->upsertLegacyUser('T001', 'AD-Minor', 'SinFamiliar',
            now()->subYears(15)->toDateString(), $cityId, $docTypeId);
        $this->upsertAdUser(
            'test.ad.minor.notutor@enso.local',
            'AD-Minor', 'SinFamiliar',
            $legacyMinor->id, $roles['student']
        );

        // ─────────────────────────────────────────────────────────────────────
        // CASO 8 — AD · ADULTO · SIN FAMILIAR
        // Birthdate en users_data. isMinor()=false → auto-aprobado
        // ─────────────────────────────────────────────────────────────────────
        $legacyAdult = $this->upsertLegacyUser('T002', 'AD-Adult', 'SinFamiliar',
            now()->subYears(30)->toDateString(), $cityId, $docTypeId);
        $this->upsertAdUser(
            'test.ad.adult.notutor@enso.local',
            'AD-Adult', 'SinFamiliar',
            $legacyAdult->id, $roles['student']
        );

        // ─────────────────────────────────────────────────────────────────────
        // CASO 9 — AD · SIN BIRTHDATE EN USERS_DATA · SIN FAMILIAR
        // users_data existe pero sin birthdate → isMinor()=null → NoBirthdateWarning
        // ─────────────────────────────────────────────────────────────────────
        $legacyNoBD = $this->upsertLegacyUser('T003', 'AD-NoBD', 'SinFamiliar',
            null, $cityId, $docTypeId);
        $this->upsertAdUser(
            'test.ad.nobd.notutor@enso.local',
            'AD-NoBD', 'SinFamiliar',
            $legacyNoBD->id, $roles['student']
        );

        // ── Resumen ───────────────────────────────────────────────────────────
        $this->command->newLine();
        $this->command->info('EnsoBirthdateTestSeeder — 9 casos creados');
        $this->command->newLine();
        $this->command->table(
            ['#', 'Email', 'Source', 'isMinor', 'Familiar', 'Resultado esperado'],
            [
                ['1', 'test.local.minor.tutor@enso.local',    'local', 'true',  'sí', 'MySpace → pending_family'],
                ['2', 'test.local.minor.notutor@enso.local',  'local', 'true',  'no', 'MySpace → NoFamilyScreen (422)'],
                ['3', 'test.local.adult.tutor@enso.local',    'local', 'false', 'sí', 'MySpace → pending_family'],
                ['4', 'test.local.adult.notutor@enso.local',  'local', 'false', 'no', 'MySpace → auto-aprobado (approved)'],
                ['5', 'test.local.nobd.tutor@enso.local',     'local', 'null',  'sí', 'MySpace → NoBirthdateWarning + pending_family'],
                ['6', 'test.local.nobd.notutor@enso.local',   'local', 'null',  'no', 'MySpace → NoBirthdateWarning + auto-aprobado'],
                ['7', 'test.ad.minor.notutor@enso.local',     'ad',    'true',  'no', 'MySpace → NoFamilyScreen (422)'],
                ['8', 'test.ad.adult.notutor@enso.local',     'ad',    'false', 'no', 'MySpace → auto-aprobado (approved)'],
                ['9', 'test.ad.nobd.notutor@enso.local',      'ad',    'null',  'no', 'MySpace → NoBirthdateWarning + auto-aprobado'],
            ]
        );
        $this->command->info('Contraseña: password');
        $this->command->newLine();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function upsertLocalStudent(
        string $email, string $name, string $lastName,
        ?string $birthdate, int $roleId
    ): EnsoUser {
        $user = EnsoUser::firstOrCreate(
            ['email' => $email],
            [
                'source'      => 'local',
                'name'        => $name,
                'last_name_1' => $lastName,
                'birthdate'   => $birthdate,
                'password'    => Hash::make('password'),
                'status'      => 'active',
            ]
        );

        // Idempotente: sincronizar birthdate si el usuario ya existía
        $user->update(['birthdate' => $birthdate]);

        $this->assignSystemGroup($user, $roleId);

        return $user;
    }

    private function upsertLegacyUser(
        string $identifier, string $name, string $lastName,
        ?string $birthdate, ?int $cityId, ?int $docTypeId
    ): User {
        $legacyUser = User::firstOrCreate(
            ['identifier' => $identifier],
            [
                'password'            => Hash::make('password'),
                'status'              => 'active',
                'locale'              => 'es',
                'alexia_guid_persona' => Str::uuid(),
            ]
        );

        // Si birthdate es null no se crea users_data: user->userData devuelve null
        // y resolvedBirthdate() retorna null → simula usuario AD sin fecha registrada.
        if ($birthdate !== null) {
            UserData::updateOrCreate(
                ['user_id' => $legacyUser->id],
                [
                    'name'             => $name,
                    'last_name_1'      => $lastName,
                    'birthdate'        => $birthdate,
                    'city_id'          => $cityId,
                    'document_type_id' => $docTypeId,
                ]
            );
        }

        return $legacyUser;
    }

    private function upsertAdUser(
        string $email, string $name, string $lastName,
        int $externalUserId, int $roleId
    ): EnsoUser {
        $user = EnsoUser::firstOrCreate(
            ['email' => $email],
            [
                'source'           => 'ad',
                'external_user_id' => $externalUserId,
                'name'             => $name,
                'last_name_1'      => $lastName,
                'status'           => 'active',
            ]
        );

        $user->update(['external_user_id' => $externalUserId]);

        $this->assignSystemGroup($user, $roleId);

        return $user;
    }

    private function assignSystemGroup(EnsoUser $user, int $roleId): void
    {
        $group = EnsoGroup::system()
            ->whereHas('roleAssignation', fn ($q) => $q->where('role_id', $roleId))
            ->first();

        if ($group) {
            DB::table('enso_users_groups')->updateOrInsert(
                ['user_id' => $user->id, 'group_id' => $group->id],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }
    }

    private function linkFamily(EnsoUser $student, EnsoUser $family, ?int $parentTypeId): void
    {
        if (!$parentTypeId) {
            return;
        }

        DB::table('enso_family_student')->updateOrInsert(
            ['student_id' => $student->id, 'family_id' => $family->id],
            [
                'relationship_type_id' => $parentTypeId,
                'created_at'           => now(),
                'updated_at'           => now(),
            ]
        );
    }
}
