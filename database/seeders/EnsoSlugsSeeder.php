<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoSlugsSeeder extends Seeder
{
    /**
     * Slugs per role.
     *
     * Each entry maps a slug (and optional description) to one or more role names.
     * The middleware `slug:X` allows access if the user's active role has that slug.
     */
    private array $slugs = [
        // ── Dashboards de sección ──────────────────────────────────────────────
        ['slug' => 'dashboard.admin',   'description' => 'Dashboard de administración',        'roles' => ['admin']],
        ['slug' => 'dashboard.sop',     'description' => 'Dashboard de orientación (SOP)',      'roles' => ['sop']],
        ['slug' => 'dashboard.teacher', 'description' => 'Dashboard docente',                   'roles' => ['teacher']],
        ['slug' => 'dashboard.student', 'description' => 'Vista gamificada del alumno',         'roles' => ['student']],
        ['slug' => 'dashboard.tutor',   'description' => 'Dashboard del tutor legal',           'roles' => ['tutor']],

        // ── Gestión de usuarios ────────────────────────────────────────────────
        ['slug' => 'users.manage',      'description' => 'Crear, editar y eliminar usuarios',   'roles' => ['admin']],

        // ── Gestión de grupos ──────────────────────────────────────────────────
        ['slug' => 'groups.manage',     'description' => 'Crear y editar grupos',               'roles' => ['admin']],
        ['slug' => 'groups.view',       'description' => 'Ver listado de grupos',               'roles' => ['admin', 'teacher', 'sop']],

        // ── Gestión de roles y slugs ───────────────────────────────────────────
        ['slug' => 'roles.manage',      'description' => 'Asignar slugs a roles',               'roles' => ['admin']],

        // ── Ejercicios y colecciones ───────────────────────────────────────────
        ['slug' => 'exercises.play',    'description' => 'Jugar ejercicios gamificados',        'roles' => ['student']],
        ['slug' => 'exercises.manage',  'description' => 'Crear y editar ejercicios',           'roles' => ['admin', 'teacher']],
        ['slug' => 'exercises.view',    'description' => 'Ver catálogo de ejercicios',          'roles' => ['admin', 'teacher', 'sop']],
        ['slug' => 'collections.manage','description' => 'Crear y editar colecciones',          'roles' => ['admin', 'teacher']],

        // ── Seguimiento SOP ────────────────────────────────────────────────────
        ['slug' => 'sop.track',         'description' => 'Registrar seguimiento de alumnos',    'roles' => ['sop']],
    ];

    public function run(): void
    {
        foreach ($this->slugs as $entry) {
            // Upsert slug
            DB::table('enso_slugs')->updateOrInsert(
                ['slug' => $entry['slug']],
                ['description' => $entry['description'], 'created_at' => now(), 'updated_at' => now()]
            );

            $slugId = DB::table('enso_slugs')->where('slug', $entry['slug'])->value('id');

            foreach ($entry['roles'] as $roleName) {
                $roleId = DB::table('enso_roles')->where('name', $roleName)->value('id');

                if (!$roleId) {
                    continue;
                }

                DB::table('enso_slugs_roles')->updateOrInsert(
                    ['role_id' => $roleId, 'slug_id' => $slugId],
                    ['created_at' => now(), 'updated_at' => now()]
                );
            }
        }
    }
}
