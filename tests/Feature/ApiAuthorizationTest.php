<?php

/*
 * Tests de autorización de las rutas /api y de descarga de adjuntos.
 *
 * Cubren los fallos de la revisión de diciembre de 2026: rutas /api protegidas
 * solo con 'auth', escalada de privilegios vía /api/roles/{id}/members,
 * exposición de seguimientos privados y adjuntos en el disco público.
 *
 * Requieren PostgreSQL (las migraciones usan CHECK constraints y DDL de pg):
 *   make test
 */

use App\Models\EnsoFile;
use App\Models\EnsoSopTracking;
use App\Models\EnsoUser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

/** Crea (o reutiliza) el rol y su grupo de sistema, y devuelve el id del rol. */
function ensoRole(string $name): int
{
    $roleId = DB::table('enso_roles')->where('name', $name)->value('id')
        ?? DB::table('enso_roles')->insertGetId([
            'name' => $name, 'created_at' => now(), 'updated_at' => now(),
        ]);

    $groupExists = DB::table('enso_roles_group_assignations')->where('role_id', $roleId)->exists();

    if (! $groupExists) {
        $groupId = DB::table('enso_groups')->insertGetId([
            'name' => "Sistema {$name}", 'is_system' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('enso_roles_group_assignations')->insert([
            'enso_group_id' => $groupId, 'role_id' => $roleId,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    return $roleId;
}

function ensoUserWithRole(string $role): EnsoUser
{
    $roleId  = ensoRole($role);
    $groupId = DB::table('enso_roles_group_assignations')->where('role_id', $roleId)->value('enso_group_id');

    $user = EnsoUser::create([
        'source' => 'local',
        'email'  => $role . '-' . uniqid() . '@enso.test',
        'name'   => ucfirst($role),
        'status' => 'active',
    ]);

    DB::table('enso_users_groups')->insert([
        'user_id' => $user->id, 'group_id' => $groupId, 'source' => 'direct',
        'created_at' => now(), 'updated_at' => now(),
    ]);

    return $user;
}

function grantSlugs(string $role, array $slugs): void
{
    $roleId = ensoRole($role);

    foreach ($slugs as $slug) {
        $slugId = DB::table('enso_slugs')->where('slug', $slug)->value('id')
            ?? DB::table('enso_slugs')->insertGetId(['slug' => $slug, 'created_at' => now(), 'updated_at' => now()]);

        DB::table('enso_slugs_roles')->insertOrIgnore([
            'role_id' => $roleId, 'slug_id' => $slugId, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }
}

beforeEach(function () {
    foreach (['admin', 'sop', 'teacher', 'student', 'family'] as $role) {
        ensoRole($role);
    }
});

// ─── Escalada de privilegios ─────────────────────────────────────────────────

it('impide que un alumno se añada al rol admin', function (string $role) {
    $user        = ensoUserWithRole($role);
    $adminRoleId = ensoRole('admin');

    $this->actingAs($user)
        ->postJson("/api/roles/{$adminRoleId}/members", ['userId' => $user->id])
        ->assertForbidden();

    expect($user->fresh()->activeRole()->name)->toBe($role);
})->with(['student', 'family', 'teacher', 'sop']);

it('permite al admin gestionar miembros de roles', function () {
    $admin   = ensoUserWithRole('admin');
    $student = ensoUserWithRole('student');
    $sopRole = ensoRole('sop');

    $this->actingAs($admin)
        ->postJson("/api/roles/{$sopRole}/members", ['userId' => $student->id])
        ->assertOk();

    expect($student->fresh()->activeRole()->name)->toBe('sop');
});

it('restringe la gestión de usuarios y roles al admin', function (string $method, string $uri) {
    $student = ensoUserWithRole('student');
    $target  = ensoUserWithRole('teacher');
    $uri     = str_replace(['{user}', '{role}'], [$target->id, ensoRole('admin')], $uri);

    $this->actingAs($student)->json($method, $uri)->assertForbidden();
})->with([
    ['GET',    '/api/users/{user}'],
    ['POST',   '/api/users/{user}/resend-invitation'],
    ['GET',    '/api/roles/{role}'],
    ['GET',    '/api/roles/{role}/members'],
    ['DELETE', '/api/roles/{role}/members/{user}'],
    ['GET',    '/api/roles/{role}/ad-groups'],
    ['POST',   '/api/roles/{role}/ad-groups'],
    ['GET',    '/api/slugs/search'],
]);

// ─── Expediente del alumno ───────────────────────────────────────────────────

it('impide a alumnos y familias leer o escribir expedientes', function (string $role, string $method, string $uri) {
    $user    = ensoUserWithRole($role);
    $student = ensoUserWithRole('student');

    $this->actingAs($user)
        ->json($method, str_replace('{id}', $student->id, $uri), ['notes' => 'x', 'mode' => 'snapshot', 'audience' => 'sop'])
        ->assertForbidden();
})->with(['student', 'family'])->with([
    ['GET',  '/api/students/{id}'],
    ['POST', '/api/students/{id}/tracking'],
    ['GET',  '/api/students/{id}/reports'],
    ['POST', '/api/students/{id}/reports'],
    ['POST', '/api/students/{id}/analyze-insight'],
    ['GET',  '/api/students/{id}/collections'],
    ['GET',  '/api/users/search'],
]);

it('no expone seguimientos privados de otros autores en /api/students/{id}', function () {
    $sop     = ensoUserWithRole('sop');
    $other   = ensoUserWithRole('sop');
    $student = ensoUserWithRole('student');

    EnsoSopTracking::create(['student_id' => $student->id, 'author_id' => $other->id, 'tracking_date' => now(), 'notes' => 'privada-ajena', 'is_private' => true]);
    EnsoSopTracking::create(['student_id' => $student->id, 'author_id' => $other->id, 'tracking_date' => now(), 'notes' => 'publica', 'is_private' => false]);
    EnsoSopTracking::create(['student_id' => $student->id, 'author_id' => $sop->id,   'tracking_date' => now(), 'notes' => 'privada-propia', 'is_private' => true]);

    $notes = collect($this->actingAs($sop)->getJson("/api/students/{$student->id}")
        ->assertOk()
        ->json('trackingEntries'))->pluck('notes');

    expect($notes)->toContain('publica', 'privada-propia')->not->toContain('privada-ajena');
});

it('registra al autor de los seguimientos creados por API', function () {
    $sop     = ensoUserWithRole('sop');
    $student = ensoUserWithRole('student');

    $this->actingAs($sop)
        ->postJson("/api/students/{$student->id}/tracking", ['notes' => 'nota'])
        ->assertOk();

    expect(EnsoSopTracking::where('student_id', $student->id)->value('author_id'))->toBe($sop->id);
});

// ─── Citas ───────────────────────────────────────────────────────────────────

it('reserva el calendario de citas al SOP', function (string $role) {
    $user = ensoUserWithRole($role);

    $id = DB::table('enso_appointments')->insertGetId([
        'title' => 'Cita', 'start_time' => now()->addDay(), 'end_time' => now()->addDay()->addHour(),
        'status' => 'approved', 'created_at' => now(), 'updated_at' => now(),
    ]);

    $this->actingAs($user)->deleteJson("/api/appointments/{$id}")->assertForbidden();
    $this->actingAs($user)->postJson('/api/appointments', [])->assertForbidden();

    expect(DB::table('enso_appointments')->where('id', $id)->exists())->toBeTrue();
})->with(['student', 'family', 'teacher', 'admin']);

// ─── Colecciones de grupo ────────────────────────────────────────────────────

it('impide a alumnos y familias modificar colecciones de grupos', function (string $role) {
    $user    = ensoUserWithRole($role);
    $groupId = DB::table('enso_groups')->insertGetId(['name' => '1A', 'created_at' => now(), 'updated_at' => now()]);

    $this->actingAs($user)
        ->putJson("/api/groups/{$groupId}/collections", ['collections' => []])
        ->assertForbidden();
})->with(['student', 'family']);

// ─── Adjuntos de seguimientos ────────────────────────────────────────────────

it('guarda los adjuntos de seguimientos en el disco privado', function () {
    Storage::fake('private');
    Storage::fake('public');

    grantSlugs('sop', ['dashboard.sop', 'support.manage']);

    $sop     = ensoUserWithRole('sop');
    $student = ensoUserWithRole('student');

    $this->actingAs($sop)->post("/sop/students/{$student->id}/report/trackings", [
        'notes' => 'nota',
        'file'  => UploadedFile::fake()->create('informe.pdf', 10, 'application/pdf'),
    ])->assertRedirect();

    $path = EnsoFile::where('table_name', 'enso_sop_tracking')->value('path');

    Storage::disk('private')->assertExists($path);
    Storage::disk('public')->assertMissing($path);
});

it('restringe la descarga de adjuntos', function () {
    Storage::fake('private');

    $author   = ensoUserWithRole('sop');
    $otherSop = ensoUserWithRole('sop');
    $student  = ensoUserWithRole('student');
    $family   = ensoUserWithRole('family');

    $tracking = EnsoSopTracking::create([
        'student_id' => $student->id, 'author_id' => $author->id,
        'tracking_date' => now(), 'notes' => 'x', 'is_private' => true,
    ]);
    Storage::disk('private')->put('trackings/a.pdf', '%PDF');
    $file = EnsoFile::create([
        'owner_id' => $author->id, 'name' => 'a.pdf', 'path' => 'trackings/a.pdf',
        'table_name' => 'enso_sop_tracking', 'fk_id' => $tracking->id, 'type' => 'pdf',
    ]);

    $url = "/files/tracking/{$file->id}";

    $this->actingAs($student)->get($url)->assertForbidden();
    $this->actingAs($family)->get($url)->assertForbidden();
    $this->actingAs($otherSop)->get($url)->assertForbidden();   // seguimiento privado ajeno
    $this->actingAs($author)->get($url)->assertOk();

    $tracking->update(['is_private' => false]);
    $this->actingAs($otherSop)->get($url)->assertOk();
});

it('permite al personal del centro usar las búsquedas de la API', function (string $role) {
    $user = ensoUserWithRole($role);

    foreach (['/api/users/search?q=a', '/api/groups/search?q=a', '/api/collections/search?q=a'] as $uri) {
        $this->actingAs($user)->getJson($uri)->assertOk();
    }
})->with(['admin', 'sop', 'teacher']);
