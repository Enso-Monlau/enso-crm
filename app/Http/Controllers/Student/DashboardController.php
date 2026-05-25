<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use App\Models\EnsoCollectionGame;
use App\Models\EnsoGameSession;
use App\Models\EnsoSopReferral;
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

        // ── 1. Grupos del alumno ──────────────────────────────────────────────────
        $groupIds = $student->ensoGroups()->pluck('enso_groups.id');

        // ── 2. Colecciones: vía grupo + asignación directa ────────────────────────
        $groupCollectionIds = DB::table('enso_collections_groups')
            ->whereIn('group_id', $groupIds)
            ->pluck('collection_id');

        $directCollectionIds = DB::table('enso_users_collections')
            ->where('user_id', $student->id)
            ->pluck('collection_id');

        $collectionIds = $groupCollectionIds->merge($directCollectionIds)->unique();

        // ── 3. IDs de collection_games con sesión válida (inválidas vuelven a aparecer como pendientes) ──
        $playedIds = EnsoGameSession::where('student_id', $student->id)
            ->where('is_valid', true)
            ->pluck('collection_game_id');

        // ── 4. Juegos pendientes ──────────────────────────────────────────────────
        $pending = EnsoCollectionGame::with(['game', 'collection'])
            ->whereIn('collection_id', $collectionIds)
            ->whereNotIn('id', $playedIds)
            ->get()
            ->map(fn($cg) => [
                'id'             => (string) $cg->id,
                'slug'           => $cg->game->slug,
                'name'           => $cg->game->name,
                'icon'           => $cg->game->icon,
                'color'          => $cg->game->color,
                'collectionName' => $cg->collection->name,
                'gamePath'       => $cg->game->path,
                'dueLabel'       => $cg->collection->due_date
                    ? Carbon::parse($cg->collection->due_date)->diffForHumans()
                    : 'Sin fecha límite',
                'params' => [
                    'minErrors' => $cg->min_errors,
                    'maxErrors' => $cg->max_errors,
                    'minTime'   => $cg->min_time,
                    'maxTime'   => $cg->max_time,
                    'xp'        => $cg->xp,
                ],
            ]);

        // ── 5. Actividad reciente ─────────────────────────────────────────────────
        $recentSessions = EnsoGameSession::with(['collectionGame.game'])
            ->where('student_id', $student->id)
            ->orderByDesc('played_at')
            ->limit(20)
            ->get();

        $toEntry = fn($session) => [
            'id'       => (string) $session->id,
            'gameName' => $session->collectionGame?->game?->name ?? '—',
            'subtitle' => $session->played_at?->isoFormat('DD MMM'),
            'xp'       => (int) ($session->collectionGame?->xp ?? 125),
            'icon'     => $session->collectionGame?->game?->icon,
            'color'    => $session->collectionGame?->game?->color,
        ];

        // ── 5b. XP total acumulado (solo sesiones válidas) ────────────────────────
        $totalXp = (int) DB::table('enso_games_sessions')
            ->join('enso_collections_games', 'enso_games_sessions.collection_game_id', '=', 'enso_collections_games.id')
            ->where('enso_games_sessions.student_id', $student->id)
            ->where('enso_games_sessions.is_valid', true)
            ->sum(DB::raw('COALESCE(enso_collections_games.xp, 125)'));

        // ── 6. Próximas citas ─────────────────────────────────────────────────────
        $upcomingSessions = EnsoAppointment::whereHas(
            'attendees',
            fn($q) => $q->where('user_id', $student->id)
        )
            ->where('status', 'approved')
            ->where('start_time', '>=', now())
            ->where('start_time', '<=', now()->addDays(14))
            ->orderBy('start_time')
            ->limit(5)
            ->get()
            ->map(fn($a) => [
                'id'    => (string) $a->id,
                'title' => $a->title,
                'date'  => Carbon::parse($a->start_time)->isoFormat('dddd D [de] MMMM'),
                'time'  => Carbon::parse($a->start_time)->format('H:i'),
            ]);

        return Inertia::render('Student/Dashboard', [
            'studentName'         => $student->fullName(),
            'todayMood'           => $student->todayMood()->value('mood'),
            'pendingGames'        => $pending,
            'activities'          => $recentSessions->map($toEntry),
            'totalXp'             => $totalXp,
            'upcomingSessions'    => $upcomingSessions,
            'hasPendingAppointment' => EnsoSopReferral::where('student_id', $student->id)
                ->where('type', 'appointment')
                ->whereIn('status', ['pending', 'pending_family'])
                ->exists(),
        ]);
    }
}
