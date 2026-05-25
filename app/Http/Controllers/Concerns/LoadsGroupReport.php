<?php

namespace App\Http\Controllers\Concerns;

use App\Models\EnsoGroup;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\DB;

trait LoadsGroupReport
{
    protected function reportGroupData(string $groupId): array
    {
        $numericId = str_starts_with($groupId, 'enso-') ? substr($groupId, 5) : $groupId;

        $group = EnsoGroup::with(['teachers', 'roleAssignation.role'])
            ->withCount('ensoUsers')
            ->findOrFail($numericId);

        $today    = today();
        $total    = DB::table('enso_student_moods')
            ->join('enso_users_groups', 'enso_student_moods.student_id', '=', 'enso_users_groups.user_id')
            ->where('enso_users_groups.group_id', $numericId)
            ->whereDate('enso_student_moods.date', $today)
            ->count();
        $positive = DB::table('enso_student_moods')
            ->join('enso_users_groups', 'enso_student_moods.student_id', '=', 'enso_users_groups.user_id')
            ->where('enso_users_groups.group_id', $numericId)
            ->whereDate('enso_student_moods.date', $today)
            ->whereIn('enso_student_moods.mood', ['good', 'great'])
            ->count();
        $climate = $total > 0 ? ($positive / $total >= 0.5 ? 'sunny' : 'cloudy') : null;

        $riskRows = DB::table('enso_student_metrics')
            ->join('enso_users_groups', 'enso_student_metrics.student_id', '=', 'enso_users_groups.user_id')
            ->where('enso_users_groups.group_id', $numericId)
            ->whereNotNull('enso_student_metrics.risk_level')
            ->groupBy('enso_student_metrics.risk_level')
            ->select('enso_student_metrics.risk_level', DB::raw('COUNT(*) as cnt'))
            ->get();
        $risk = ['low' => 0, 'medium' => 0, 'high' => 0];
        foreach ($riskRows as $row) {
            if (array_key_exists($row->risk_level, $risk)) {
                $risk[$row->risk_level] = (int) $row->cnt;
            }
        }

        return [
            'id'            => "enso-{$numericId}",
            'name'          => $group->name,
            'roleName'      => $group->roleAssignation?->role?->name,
            'teachers'      => $group->teachers->map(fn($t) => [
                'id'   => (string) $t->id,
                'name' => $t->fullName(),
            ])->toArray(),
            'studentsCount' => $group->enso_users_count,
            'climate'       => $climate,
            'risk'          => $risk,
        ];
    }

    protected function reportGroupMembers(string $groupId): array
    {
        $numericId = str_starts_with($groupId, 'enso-') ? substr($groupId, 5) : $groupId;

        $students   = EnsoUser::with(['todayMood', 'studentMetric'])
            ->whereHas('ensoGroups', fn($q) => $q->where('enso_groups.id', $numericId))
            ->whereNull('deleted_at')
            ->orderByRaw("COALESCE(name,'') ASC")
            ->get();

        $studentIds = $students->pluck('id');

        $groupGameIds = DB::table('enso_collections_groups')
            ->join('enso_collections_games', 'enso_collections_games.collection_id', '=', 'enso_collections_groups.collection_id')
            ->where('enso_collections_groups.group_id', $numericId)
            ->pluck('enso_collections_games.id')
            ->unique();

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

        return $students->map(function ($u) use ($groupGameIds, $directGamesByStudent, $completedByStudent) {
            $directGameIds  = $directGamesByStudent->get((string) $u->id, collect())->pluck('game_id');
            $allGameIds     = $groupGameIds->merge($directGameIds)->unique();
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
                'email'          => $u->email ?? '',
                'risk'           => $u->studentMetric?->risk_level,
                'mood'           => $u->todayMood?->mood,
                'totalGames'     => $totalGames,
                'completedGames' => $completedGames,
                'completionPct'  => $completionPct,
            ];
        })->toArray();
    }

    protected function reportGroupCollections(string $groupId): array
    {
        $numericId = str_starts_with($groupId, 'enso-') ? substr($groupId, 5) : $groupId;
        $group     = EnsoGroup::findOrFail($numericId);

        return $group->collections()
            ->select('enso_collections.id', 'enso_collections.name', 'enso_collections.due_date', 'enso_collections.created_at')
            ->withCount('games')
            ->latest('enso_collections.created_at')
            ->get()
            ->map(fn($c) => [
                'id'         => (string) $c->id,
                'name'       => $c->name,
                'dueDate'    => $c->due_date?->format('Y-m-d\TH:i'),
                'gamesCount' => $c->games_count,
            ])
            ->toArray();
    }
}
