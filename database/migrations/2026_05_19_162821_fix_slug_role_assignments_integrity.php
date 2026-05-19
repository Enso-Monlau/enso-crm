<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // ── 1. Quitar exercises.manage de admin ───────────────────────────────
        $this->detach('exercises.manage', 'admin');

        // ── 2. Quitar exercises.view de admin ─────────────────────────────────
        $this->detach('exercises.view', 'admin');

        // ── 3. Quitar collections.manage de admin ─────────────────────────────
        $this->detach('collections.manage', 'admin');

        // ── 4. Quitar collections.manage de teacher ───────────────────────────
        $this->detach('collections.manage', 'teacher');

        // ── 5. Quitar groups.view de admin ────────────────────────────────────
        // Admin gestiona grupos directamente; groups.view es solo lectura para staff.
        $this->detach('groups.view', 'admin');

        // ── 6. Crear slug collections.view → teacher ──────────────────────────
        DB::table('enso_slugs')->updateOrInsert(
            ['slug' => 'collections.view'],
            ['description' => 'Ver colecciones disponibles (solo lectura)', 'created_at' => now(), 'updated_at' => now()]
        );
        $this->attach('collections.view', 'teacher');

        // ── 7. Crear slug requests.send → sop, teacher ────────────────────────
        DB::table('enso_slugs')->updateOrInsert(
            ['slug' => 'requests.send'],
            ['description' => 'Enviar solicitudes a la administración', 'created_at' => now(), 'updated_at' => now()]
        );
        $this->attach('requests.send', 'sop');
        $this->attach('requests.send', 'teacher');

        // ── 8. Crear slug requests.resolve → admin ────────────────────────────
        DB::table('enso_slugs')->updateOrInsert(
            ['slug' => 'requests.resolve'],
            ['description' => 'Ver y resolver solicitudes recibidas', 'created_at' => now(), 'updated_at' => now()]
        );
        $this->attach('requests.resolve', 'admin');
    }

    public function down(): void
    {
        $this->attach('exercises.manage', 'admin');
        $this->attach('exercises.view', 'admin');
        $this->attach('collections.manage', 'admin');
        $this->attach('collections.manage', 'teacher');
        $this->attach('groups.view', 'admin');
        $this->detach('collections.view', 'teacher');
        $this->detach('requests.send', 'sop');
        $this->detach('requests.send', 'teacher');
        $this->detach('requests.resolve', 'admin');
    }

    private function attach(string $slug, string $role): void
    {
        $slugId = DB::table('enso_slugs')->where('slug', $slug)->value('id');
        $roleId = DB::table('enso_roles')->where('name', $role)->value('id');
        if (!$slugId || !$roleId) return;

        DB::table('enso_slugs_roles')->updateOrInsert(
            ['slug_id' => $slugId, 'role_id' => $roleId],
            ['created_at' => now(), 'updated_at' => now()]
        );
    }

    private function detach(string $slug, string $role): void
    {
        $slugId = DB::table('enso_slugs')->where('slug', $slug)->value('id');
        $roleId = DB::table('enso_roles')->where('name', $role)->value('id');
        if (!$slugId || !$roleId) return;

        DB::table('enso_slugs_roles')
            ->where('slug_id', $slugId)
            ->where('role_id', $roleId)
            ->delete();
    }
};
