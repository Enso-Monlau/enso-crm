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
                'id'             => (string) $cg->id,
                'slug'           => $cg->game->slug,
                'name'           => $cg->game->name,
                'collectionName' => $cg->collection->name,
                'gamePath'       => $cg->game->path,
                'xp'             => $cg->xp,
                'dueLabel'       => $cg->collection->due_date
                    ? Carbon::parse($cg->collection->due_date)->diffForHumans()
                    : 'Sin fecha límite',
                'params' => [
                    'xp'         => $cg->xp,
                    'riskRules'  => $cg->risk_rules ?? [],
                ],
            ]);

        // ── 5. Actividad reciente ──────────────────────────────────────────────
        $recentSessions = EnsoGameSession::with(['collectionGame.game', 'collectionGame'])
            ->where('student_id', $student->id)
            ->orderByDesc('played_at')
            ->limit(20)
            ->get();

        $now = now();

        $toEntry = function ($session) {
            $numErrors = (int) ($session->data['numErrors'] ?? 0);
            $xp        = $session->collectionGame?->xp;
            return [
                'id'            => (string) $session->id,
                'gameName'      => $session->collectionGame?->game?->name ?? '—',
                'subtitle'      => $session->played_at?->isoFormat('DD MMM'),
                'xp'            => $xp,
                'points'        => max(0, 100 - $numErrors * 10),
                'pointsVariant' => match (true) {
                    $numErrors === 0 => 'complete',
                    $numErrors < 5   => 'partial',
                    default          => 'incomplete',
                },
                'dotColor' => '#5D44A6',
            ];
        };

        $weekActivity  = $recentSessions
            ->filter(fn($s) => $s->played_at?->gte($now->copy()->subWeek()))
            ->map($toEntry)
            ->values();

        $monthActivity = $recentSessions
            ->filter(fn($s) => $s->played_at?->gte($now->copy()->subMonth()))
            ->map($toEntry)
            ->values();

        // ── 6. XP total acumulado ──────────────────────────────────────────────
        $totalXp = (int) DB::table('enso_games_sessions')
            ->join('enso_collections_games', 'enso_games_sessions.collection_game_id', '=', 'enso_collections_games.id')
            ->where('enso_games_sessions.student_id', $student->id)
            ->whereNotNull('enso_collections_games.xp')
            ->sum('enso_collections_games.xp');

        return Inertia::render('Student/Dashboard', [
            'studentName'   => $student->fullName(),
            'todayMood'     => $student->todayMood()->value('mood'),
            'pendingGames'  => $pending,
            'weekActivity'  => $weekActivity,
            'monthActivity' => $monthActivity,
            'totalXp'       => $totalXp,
        ]);
    }
}
