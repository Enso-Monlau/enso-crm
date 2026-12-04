<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * Limita al profesorado a su propio alumnado y a sus grupos.
 *
 * Uso: ->middleware('teacher.scope:student')  (parámetro de ruta {id} = alumno)
 *      ->middleware('teacher.scope:group')    (parámetro de ruta {id} = grupo)
 *
 * Solo actúa cuando el rol activo es 'teacher'; SOP y admin no se ven
 * afectados. Un alumno pertenece a un docente si está en algún grupo que el
 * docente gestiona (enso_group_teachers), igual que en Teacher\StudentsController.
 */
class EnsureTeacherScope
{
    public function handle(Request $request, Closure $next, string $resource = 'student'): Response
    {
        $user = $request->user();

        if ($user?->activeRole()?->name !== 'teacher') {
            return $next($request);
        }

        $id = $request->route('id');
        abort_unless(is_numeric($id), 404);

        $managedGroupIds = DB::table('enso_group_teachers')
            ->where('teacher_id', $user->id)
            ->pluck('group_id');

        $allowed = match ($resource) {
            'group'   => $managedGroupIds->contains((int) $id),
            'student' => DB::table('enso_users_groups')
                ->where('user_id', (int) $id)
                ->whereIn('group_id', $managedGroupIds)
                ->exists(),
            default   => false,
        };

        abort_unless($allowed, 403, 'Este alumno o grupo no pertenece a tus clases.');

        return $next($request);
    }
}
