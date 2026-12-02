<?php

/*
 * Mejoras de rendimiento y seguridad (dic-2026):
 *  - el profesorado solo accede a alumnado y grupos que gestiona
 *  - rate limiting del login
 *  - rol activo memorizado por petición
 *  - adjuntos de seguimientos cargados sin N+1
 */

use App\Models\EnsoFile;
use App\Models\EnsoSopTracking;
use App\Models\EnsoUser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    foreach (['admin', 'sop', 'teacher', 'student', 'family'] as $role) {
        ensoRole($role);
    }
});

/** Crea un grupo de clase con el docente y los alumnos indicados. */
function classGroup(EnsoUser $teacher, EnsoUser ...$students): int
{
    $groupId = DB::table('enso_groups')->insertGetId([
        'name' => 'Clase ' . uniqid(), 'created_at' => now(), 'updated_at' => now(),
    ]);
    DB::table('enso_group_teachers')->insert([
        'group_id' => $groupId, 'teacher_id' => $teacher->id, 'created_at' => now(), 'updated_at' => now(),
    ]);
    foreach ($students as $student) {
        DB::table('enso_users_groups')->insert([
            'user_id' => $student->id, 'group_id' => $groupId, 'source' => 'direct',
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    return $groupId;
}

// ─── Ámbito del profesorado ──────────────────────────────────────────────────

it('permite al docente ver el expediente de su alumnado y no el de otros', function () {
    $teacher  = ensoUserWithRole('teacher');
    $mine     = ensoUserWithRole('student');
    $notMine  = ensoUserWithRole('student');
    classGroup($teacher, $mine);

    $this->actingAs($teacher)->getJson("/api/students/{$mine->id}")->assertOk();
    $this->actingAs($teacher)->getJson("/api/students/{$notMine->id}")->assertForbidden();
    $this->actingAs($teacher)->getJson("/api/students/{$notMine->id}/reports")->assertForbidden();
    $this->actingAs($teacher)->postJson("/api/students/{$notMine->id}/tracking", ['notes' => 'x'])->assertForbidden();
});

it('no limita al SOP por grupos', function () {
    $sop     = ensoUserWithRole('sop');
    $student = ensoUserWithRole('student');

    $this->actingAs($sop)->getJson("/api/students/{$student->id}")->assertOk();
});

it('limita las colecciones de grupo a los grupos del docente', function () {
    $teacher  = ensoUserWithRole('teacher');
    $myGroup  = classGroup($teacher);
    $other    = DB::table('enso_groups')->insertGetId(['name' => 'Otra', 'created_at' => now(), 'updated_at' => now()]);

    $this->actingAs($teacher)->getJson("/api/groups/{$myGroup}/collections")->assertOk();
    $this->actingAs($teacher)->getJson("/api/groups/{$other}/collections")->assertForbidden();
});

it('limita el informe Inertia del docente a su alumnado', function () {
    grantSlugs('teacher', ['dashboard.teacher', 'students.view']);

    $teacher = ensoUserWithRole('teacher');
    $mine    = ensoUserWithRole('student');
    $notMine = ensoUserWithRole('student');
    classGroup($teacher, $mine);

    $this->withoutVite();
    $this->actingAs($teacher)->get("/teacher/students/{$mine->id}/report")->assertOk();
    $this->actingAs($teacher)->get("/teacher/students/{$notMine->id}/report")->assertForbidden();
});

// ─── Rate limiting ───────────────────────────────────────────────────────────

it('limita los intentos de login a 5 por minuto', function () {
    EnsoUser::create([
        'source' => 'local', 'email' => 'demo@enso.test', 'status' => 'active',
        'password' => Hash::make('correcta'),
    ]);

    foreach (range(1, 5) as $_) {
        $this->post('/login', ['email' => 'demo@enso.test', 'password' => 'mala'])->assertStatus(302);
    }

    $this->post('/login', ['email' => 'demo@enso.test', 'password' => 'mala'])->assertStatus(429);
});

it('no bloquea a otras cuentas que comparten la IP del centro', function () {
    foreach (range(1, 6) as $_) {
        $this->post('/login', ['email' => 'atacada@enso.test', 'password' => 'mala']);
    }

    // Misma IP (NAT del centro), otra cuenta: sigue pudiendo intentarlo
    $this->post('/login', ['email' => 'otra@enso.test', 'password' => 'mala'])->assertStatus(302);
    $this->post('/login', ['email' => 'ATACADA@enso.test', 'password' => 'mala'])->assertStatus(429);
});

// ─── Rendimiento ─────────────────────────────────────────────────────────────

it('memoriza el rol activo dentro de la misma instancia', function () {
    $user = ensoUserWithRole('sop');

    DB::enableQueryLog();
    $user->activeRole();
    $first = count(DB::getQueryLog());
    $user->activeRole();
    $user->activeRole();
    $total = count(DB::getQueryLog());

    expect($first)->toBeGreaterThan(0)
        ->and($total)->toBe($first)
        ->and($user->activeRole()->name)->toBe('sop')
        ->and($user->forgetActiveRole()->activeRole()->name)->toBe('sop');
});

it('carga los adjuntos de seguimientos sin una consulta por seguimiento', function () {
    grantSlugs('sop', ['dashboard.sop', 'support.manage']);
    $sop     = ensoUserWithRole('sop');
    $student = ensoUserWithRole('student');
    $this->withoutVite();

    $addTracking = function () use ($sop, $student) {
        $t = EnsoSopTracking::create([
            'student_id' => $student->id, 'author_id' => $sop->id,
            'tracking_date' => now(), 'notes' => 'n', 'is_private' => false,
        ]);
        EnsoFile::create([
            'owner_id' => $sop->id, 'name' => 'a.pdf', 'path' => 'trackings/a.pdf',
            'table_name' => 'enso_sop_tracking', 'fk_id' => $t->id, 'type' => 'pdf',
        ]);
    };

    $countQueries = function () use ($sop, $student) {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->actingAs($sop)->get("/sop/students/{$student->id}/report")->assertOk();
        $n = count(DB::getQueryLog());
        DB::disableQueryLog();

        return $n;
    };

    $addTracking();
    $countQueries();                 // calentamiento: la primera petición resuelve cachés
    $withOne = $countQueries();

    foreach (range(1, 5) as $_) {
        $addTracking();
    }
    $withSix = $countQueries();

    expect($withSix)->toBe($withOne);

    // Los adjuntos siguen llegando a la vista
    $this->actingAs($sop)->get("/sop/students/{$student->id}/report")
        ->assertInertia(fn ($page) => $page->has('trackings', 6)->has('trackings.0.files', 1));
});
