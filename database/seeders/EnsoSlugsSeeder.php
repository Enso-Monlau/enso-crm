<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoSlugsSeeder extends Seeder
{
    /**
     * Definición canónica de slugs del sistema.
     *
     * Cada entrada declara un slug, su descripción legible y los roles que lo poseen.
     * El middleware `slug:X` concede acceso si el rol activo del usuario tiene ese slug.
     *
     * ────────────────────────────────────────────────────────────────────
     * ROLES DEL SISTEMA
     * ─────────────────
     * admin   → Administración: usuarios, grupos, roles, solicitudes recibidas
     * sop     → Orientación/Psicología: seguimiento, ejercicios, colecciones, solicitudes
     * teacher → Docente: alumnos, colecciones (solo lectura), solicitudes
     * student → Alumno: plataforma de juego y solicitud de apoyo
     * family  → Familiar / Tutor legal: panel del hijo y aprobaciones
     * ────────────────────────────────────────────────────────────────────
     */
    private array $slugs = [

        // ── Dashboards de sección (puerta de entrada por rol) ─────────────────
        ['slug' => 'dashboard.admin',   'description' => 'Dashboard de administración',      'roles' => ['admin']],
        ['slug' => 'dashboard.sop',     'description' => 'Dashboard de orientación (SOP)',   'roles' => ['sop']],
        ['slug' => 'dashboard.teacher', 'description' => 'Dashboard docente',                'roles' => ['teacher']],
        ['slug' => 'dashboard.student', 'description' => 'Dashboard del alumno (juego)',     'roles' => ['student']],
        ['slug' => 'dashboard.tutor',   'description' => 'Dashboard del tutor legal',        'roles' => ['family']],

        // ── Gestión de usuarios (admin) ────────────────────────────────────────
        ['slug' => 'users.manage',       'description' => 'Crear, editar y eliminar usuarios',  'roles' => ['admin']],
        ['slug' => 'users.assign-role',  'description' => 'Asignar roles a usuarios',           'roles' => ['admin']],
        ['slug' => 'users.assign-tutor', 'description' => 'Asignar tutor legal a un alumno',   'roles' => ['admin']],

        // ── Gestión de grupos (admin) ──────────────────────────────────────────
        ['slug' => 'groups.manage',       'description' => 'Crear, editar y eliminar grupos',   'roles' => ['admin']],
        ['slug' => 'groups.assign-role',  'description' => 'Asignar roles a grupos',            'roles' => ['admin']],
        ['slug' => 'groups.assign-staff', 'description' => 'Asignar docente/SOP a un grupo',   'roles' => ['admin']],

        // ── Visualización de grupos y alumnos (staff) ─────────────────────────
        ['slug' => 'groups.view',   'description' => 'Ver listado de grupos del sistema',       'roles' => ['teacher', 'sop']],
        ['slug' => 'students.view', 'description' => 'Navegar por los propios alumnos',         'roles' => ['teacher', 'sop']],
        ['slug' => 'results.view',  'description' => 'Ver resultados y actividad de alumnos',   'roles' => ['teacher', 'sop']],

        // ── Roles y slugs (admin — vista informativa) ──────────────────────────
        ['slug' => 'roles.manage', 'description' => 'Ver y editar roles del sistema y sus permisos', 'roles' => ['admin']],

        // ── Ejercicios ────────────────────────────────────────────────────────
        // Admin ya no gestiona ejercicios (funcionalidad eliminada).
        ['slug' => 'exercises.manage', 'description' => 'Crear y editar ejercicios/juegos (contenido)', 'roles' => ['sop']],
        ['slug' => 'exercises.view',   'description' => 'Ver catálogo de ejercicios disponibles',       'roles' => ['teacher', 'sop']],
        ['slug' => 'exercises.play',   'description' => 'Jugar ejercicios gamificados',                 'roles' => ['student']],

        // ── Colecciones ───────────────────────────────────────────────────────
        // SOP crea y gestiona colecciones.
        // Teacher solo puede consultar las colecciones disponibles (sin crear ni editar).
        // Admin ya no gestiona colecciones (funcionalidad eliminada).
        ['slug' => 'collections.manage', 'description' => 'Crear colecciones y asignarlas a grupos', 'roles' => ['sop']],
        ['slug' => 'collections.view',   'description' => 'Ver colecciones disponibles (solo lectura)', 'roles' => ['teacher']],

        // ── Solicitudes a administración ──────────────────────────────────────
        // SOP y Teacher pueden enviar solicitudes al admin (widget en Header).
        // Admin las recibe y resuelve desde /admin/requests.
        ['slug' => 'requests.send',    'description' => 'Enviar solicitudes a la administración',   'roles' => ['sop', 'teacher']],
        ['slug' => 'requests.resolve', 'description' => 'Ver y resolver solicitudes recibidas',     'roles' => ['admin']],

        // ── Apoyo psicológico (SOP) ───────────────────────────────────────────
        ['slug' => 'support.manage', 'description' => 'Gestionar casos de apoyo psicológico',          'roles' => ['sop']],
        ['slug' => 'chat.access',    'description' => 'Acceso al chat en tiempo real (caso aprobado)', 'roles' => ['sop', 'student']],

        // ── Alumno ────────────────────────────────────────────────────────────
        ['slug' => 'mood.set',        'description' => 'Registrar estado de ánimo diario',   'roles' => ['student']],
        ['slug' => 'support.request', 'description' => 'Solicitar apoyo psicológico',        'roles' => ['student']],

        // ── Familiar (Tutor legal) ────────────────────────────────────────────
        ['slug' => 'children.view',   'description' => 'Ver actividad e historial del hijo',          'roles' => ['family']],
        ['slug' => 'support.approve', 'description' => 'Aprobar solicitudes de apoyo del hijo',       'roles' => ['family']],

    ];

    public function run(): void
    {
        // Upsert slugs (description may change over time)
        foreach ($this->slugs as $entry) {
            DB::table('enso_slugs')->updateOrInsert(
                ['slug' => $entry['slug']],
                ['description' => $entry['description'], 'updated_at' => now(), 'created_at' => now()]
            );
        }

        // Rebuild all slug-role associations from scratch to ensure authoritative state.
        // Only touches slugs declared in this seeder.
        $managedSlugs = array_column($this->slugs, 'slug');
        $managedSlugIds = DB::table('enso_slugs')->whereIn('slug', $managedSlugs)->pluck('id');

        DB::table('enso_slugs_roles')->whereIn('slug_id', $managedSlugIds)->delete();

        foreach ($this->slugs as $entry) {
            $slugId = DB::table('enso_slugs')->where('slug', $entry['slug'])->value('id');

            foreach ($entry['roles'] as $roleName) {
                $roleId = DB::table('enso_roles')->where('name', $roleName)->value('id');
                if (!$roleId) continue;

                DB::table('enso_slugs_roles')->insert([
                    'role_id'    => $roleId,
                    'slug_id'    => $slugId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }
}
