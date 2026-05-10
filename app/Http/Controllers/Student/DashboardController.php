<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\EnsoCollectionGame;
use App\Models\EnsoGameSession;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        /** @var \App\Models\EnsoUser $student */
        $student = Auth::user();

        // ── 1. Grupos Enso a los que pertenece el alumno ──────────────────────
        $groupIds = $student->ensoGroups()->pluck('enso_groups.id');

        // ── 2. Colecciones asignadas a esos grupos ────────────────────────────
        $collectionIds = DB::table('enso_collections_groups')
            ->whereIn('group_id', $groupIds)
            ->pluck('collection_id');

        // ── 3. IDs de collection_games ya jugados por este alumno ─────────────
        $playedIds = EnsoGameSession::where('student_id', $student->id)
            ->pluck('collection_game_id');

        // ── 4. Juegos pendientes (collection_games sin sesión registrada) ──────
        $pending = EnsoCollectionGame::with(['game', 'collection'])
            ->whereIn('collection_id', $collectionIds)
            ->whereNotIn('id', $playedIds)
            ->get()
            ->map(fn($cg) => [
                // IMPORTANTE: id = collection_game_id, usado en POST /student/game/{id}/result
                'id'             => (string) $cg->id,
                'slug'           => $cg->game->slug,   // para el registro slug→componente
                'name'           => $cg->game->name,
                'collectionName' => $cg->collection->name,
                'gamePath'       => $cg->game->path,   // fallback iframe URL
                'dueLabel'       => $cg->collection->due_date
                    ? Carbon::parse($cg->collection->due_date)->diffForHumans()
                    : 'Sin fecha límite',
                // Parámetros de configuración que el juego recibe al arrancar (segundos)
                'params' => [
                    'minErrors' => $cg->min_errors,
                    'maxErrors' => $cg->max_errors,
                    'minTime'   => $cg->min_time,
                    'maxTime'   => $cg->max_time,
                    'xp'        => $cg->xp,
                ],
            ]);

        // ── 5. Actividad reciente ──────────────────────────────────────────────
        $recentSessions = EnsoGameSession::with(['collectionGame.game'])
            ->where('student_id', $student->id)
            ->orderByDesc('played_at')
            ->limit(20)
            ->get();

        $now = now();

        $toEntry = fn($session) => [
            'id'            => (string) $session->id,
            'gameName'      => $session->collectionGame->game->name ?? '—',
            'subtitle'      => $session->played_at?->isoFormat('DD MMM'),
            'points'        => max(0, 100 - (($session->data['numErrors'] ?? 0) * 10)),
            'pointsVariant' => match (true) {
                ($session->data['numErrors'] ?? 0) === 0 => 'complete',
                ($session->data['numErrors'] ?? 0) < 5   => 'partial',
                default                                   => 'incomplete',
            },
            'dotColor' => '#5D44A6',
        ];

        $weekActivity  = $recentSessions
            ->filter(fn($s) => $s->played_at?->gte($now->copy()->subWeek()))
            ->map($toEntry)
            ->values();

        $monthActivity = $recentSessions
            ->filter(fn($s) => $s->played_at?->gte($now->copy()->subMonth()))
            ->map($toEntry)
            ->values();

        return Inertia::render('Student/Dashboard', [
            'studentName'   => $student->fullName(),
            'todayMood'     => null, // TODO: desde enso_student_moods cuando exista
            'pendingGames'  => $pending,
            'weekActivity'  => $weekActivity,
            'monthActivity' => $monthActivity,
        ]);
    }
}
