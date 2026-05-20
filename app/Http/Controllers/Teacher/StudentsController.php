<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class StudentsController extends Controller
{
    public function index(Request $request)
    {
        $myGroupIds = $this->myManagedGroupIds();

        $query = EnsoUser::query()
            ->with(['activeRoleAssignation.role', 'ensoGroups', 'todayMood', 'studentMetric'])
            ->whereHas('ensoRoleAssignations.role', fn($q) => $q->where('name', 'student'))
            ->whereHas('ensoGroups', fn($q) => $q->whereIn('enso_groups.id', $myGroupIds))
            ->whereNull('deleted_at');

        if ($search = $request->input('search')) {
            $query->where(fn($q) => $q
                ->whereRaw("CONCAT(COALESCE(name,''), ' ', COALESCE(last_name_1,'')) ILIKE ?", ["%{$search}%"])
                ->orWhere('email', 'ilike', "%{$search}%")
                ->orWhere('dni',   'ilike', "%{$search}%")
            );
        }

        $students   = $query->orderByRaw("COALESCE(name,'') ASC")->paginate(10);
        $studentIds = $students->pluck('id');

        // ── Datos de progreso (3 queries bulk, sin N+1) ───────────────────────────

        // game_id por grupo — para filtrar per-alumno según sus grupos reales
        $gameIdsByGroup = DB::table('enso_collections_groups')
            ->join('enso_collections_games', 'enso_collections_games.collection_id', '=', 'enso_collections_groups.collection_id')
            ->whereIn('enso_collections_groups.group_id', $myGroupIds)
            ->select('enso_collections_groups.group_id', 'enso_collections_games.id as game_id')
            ->get()
            ->groupBy('group_id')
            ->map(fn($rows) => $rows->pluck('game_id'));

        $directGamesByStudent = DB::table('enso_users_collections')
            ->join('enso_collections_games', 'enso_collections_games.collection_id', '=', 'enso_users_collections.collection_id')
            ->whereIn('enso_users_collections.user_id', $studentIds)
            ->select('enso_users_collections.user_id', 'enso_collections_games.id as game_id')
            ->get()
            ->groupBy('user_id');

        $completedByStudent = DB::table('enso_games_sessions')
            ->whereIn('student_id', $studentIds)
            ->where('is_valid', true)
            ->select('student_id', 'collection_game_id')
            ->distinct()
            ->get()
            ->groupBy('student_id');

        return Inertia::render('Teacher/MyClass/MyStudents', [
            'students' => $students->map(function ($u) use ($gameIdsByGroup, $directGamesByStudent, $completedByStudent) {
                $studentGroupIds = $u->ensoGroups->pluck('id')->map(fn($id) => (string) $id);
                $groupGameIds    = $gameIdsByGroup->only($studentGroupIds->toArray())->flatten()->unique();
                $directGameIds   = $directGamesByStudent->get((string) $u->id, collect())->pluck('game_id');
                $allGameIds      = $groupGameIds->merge($directGameIds)->unique();
                $totalGames     = $allGameIds->count();
                $completedGames = $totalGames > 0
                    ? $completedByStudent->get((string) $u->id, collect())
                        ->whereIn('collection_game_id', $allGameIds->toArray())
                        ->count()
                    : 0;
                $completionPct  = $totalGames > 0 ? (int) round(($completedGames / $totalGames) * 100) : 0;

                return [
                    'id'             => (string) $u->id,
                    'name'           => $u->fullName(),
                    'dni'            => $u->dni   ?? '',
                    'email'          => $u->email ?? '',
                    'role'           => $u->activeRoleAssignation?->role?->name ?? 'student',
                    'source'         => $u->source,
                    'status'         => $u->deleted_at ? 'inactive' : 'active',
                    'group'          => $u->ensoGroups->first()?->name,
                    'risk'           => $u->studentMetric?->risk_level,
                    'mood'           => $u->todayMood?->mood,
                    'totalGames'     => $totalGames,
                    'completedGames' => $completedGames,
                    'completionPct'  => $completionPct,
                ];
            }),
            'pagination' => $this->paginationMeta($students),
            'filters'    => $request->only(['search']),
        ]);
    }
}
