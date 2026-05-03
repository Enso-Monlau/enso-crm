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
     * admin   → Administración: gestiona usuarios, grupos y asignaciones
     * sop     → Orientación/Psicología: seguimiento clínico y apoyo al alumno
     * teacher → Docente: seguimiento educativo y gestión de colecciones
     * student → Alumno: plataforma de juego y solicitud de apoyo
     * tutor   → Tutor legal: panel de seguimiento del hijo y aprobación de solicitudes
     * ────────────────────────────────────────────────────────────────────
     */
    private array $slugs = [

        // ── Dashboards de sección (puerta de entrada por rol) ─────────────────
        ['slug' => 'dashboard.admin',   'description' => 'Dashboard de administración',      'roles' => ['admin']],
        ['slug' => 'dashboard.sop',     'description' => 'Dashboard de orientación (SOP)',   'roles' => ['sop']],
        ['slug' => 'dashboard.teacher', 'description' => 'Dashboard docente',                'roles' => ['teacher']],
        ['slug' => 'dashboard.student', 'description' => 'Dashboard del alumno (juego)',     'roles' => ['student']],
        ['slug' => 'dashboard.tutor',   'description' => 'Dashboard del tutor legal',        'roles' => ['tutor']],

        // ── Gestión de usuarios (admin) ────────────────────────────────────────
        ['slug' => 'users.manage',       'description' => 'Crear, editar y eliminar usuarios',           'roles' => ['admin']],
        ['slug' => 'users.assign-role',  'description' => 'Asignar roles a usuarios',                   'roles' => ['admin']],
        ['slug' => 'users.assign-tutor', 'description' => 'Asignar tutor legal a un alumno',            'roles' => ['admin']],

        // ── Gestión de grupos (admin) ──────────────────────────────────────────
        ['slug' => 'groups.manage',       'description' => 'Crear, editar y eliminar grupos',            'roles' => ['admin']],
        ['slug' => 'groups.assign-role',  'description' => 'Asignar roles a grupos',                    'roles' => ['admin']],
        ['slug' => 'groups.assign-staff', 'description' => 'Asignar docente/SOP a un grupo',            'roles' => ['admin']],

        // ── Visualización de grupos y alumnos (admin + staff) ─────────────────
        ['slug' => 'groups.view',    'description' => 'Ver listado de grupos del sistema',  'roles' => ['admin', 'teacher', 'sop']],
        ['slug' => 'students.view',  'description' => 'Navegar por los propios alumnos',   'roles' => ['teacher', 'sop']],
        ['slug' => 'results.view',   'description' => 'Ver resultados y actividad de alumnos', 'roles' => ['teacher', 'sop']],

        // ── Roles y slugs (admin — vista informativa) ──────────────────────────
        ['slug' => 'roles.manage', 'description' => 'Ver roles del sistema y sus permisos', 'roles' => ['admin']],

        // ── Ejercicios ────────────────────────────────────────────────────────
        ['slug' => 'exercises.manage', 'description' => 'Crear y editar ejercicios/juegos (contenido)', 'roles' => ['admin', 'sop']],
        ['slug' => 'exercises.view',   'description' => 'Ver catálogo de ejercicios disponibles',       'roles' => ['admin', 'teacher', 'sop']],
        ['slug' => 'exercises.play',   'description' => 'Jugar ejercicios gamificados',                 'roles' => ['student']],

        // ── Colecciones ───────────────────────────────────────────────────────
        // Admin, teacher y sop pueden crear colecciones y asignarlas a grupos.
        // Admin además puede asignarlas a usuarios individuales.
        ['slug' => 'collections.manage', 'description' => 'Crear colecciones, tags y asignarlas a grupos', 'roles' => ['admin', 'teacher', 'sop']],

        // ── Apoyo psicológico (SOP) ───────────────────────────────────────────
        ['slug' => 'support.manage',  'description' => 'Gestionar casos de apoyo psicológico',          'roles' => ['sop']],
        ['slug' => 'chat.access',     'description' => 'Acceso al chat en tiempo real (caso aprobado)', 'roles' => ['sop', 'student']],

        // ── Alumno ────────────────────────────────────────────────────────────
        ['slug' => 'mood.set',        'description' => 'Registrar estado de ánimo diario',              'roles' => ['student']],
        ['slug' => 'support.request', 'description' => 'Solicitar apoyo psicológico',                   'roles' => ['student']],

        // ── Tutor legal ───────────────────────────────────────────────────────
        ['slug' => 'children.view',   'description' => 'Ver actividad e historial del hijo',            'roles' => ['tutor']],
        ['slug' => 'support.approve', 'description' => 'Aprobar solicitudes de apoyo del hijo',         'roles' => ['tutor']],

        // ── Comunicación interna (todos excepto alumno) ───────────────────────
        ['slug' => 'mail.access', 'description' => 'Acceso al sistema de correo interno',               'roles' => ['admin', 'sop', 'teacher', 'tutor']],
    ];

    public function run(): void
    {
        foreach ($this->slugs as $entry) {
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
