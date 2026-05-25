<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoGameSession;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        /** @var \App\Models\EnsoUser $teacher */
        $teacher = Auth::user();

        $groups = $teacher->managedGroups()->with([
            'ensoUsers' => fn($q) => $q
                ->whereHas('ensoGroups.roleAssignation.role', fn($r) => $r->where('name', 'student'))
                ->with('studentMetric'),
            'collections.collectionGames',
        ])->latest('enso_groups.created_at')->get();

        $students = $groups->pluck('ensoUsers')->flatten()->unique('id');

        $pendingStudents = $students->map(function ($student) use ($groups) {
            $studentGroups = $groups->filter(
                fn($g) => $g->ensoUsers->contains('id', $student->id)
            );

            $collectionGameIds = $studentGroups
                ->pluck('collections')
                ->flatten()
                ->pluck('collectionGames')
                ->flatten()
                ->pluck('id');

            if ($collectionGameIds->isEmpty()) {
                return null;
            }

            $totalGames = $collectionGameIds->count();

            $playedCount = EnsoGameSession::where('student_id', $student->id)
                ->whereIn('collection_game_id', $collectionGameIds)
                ->distinct('collection_game_id')
                ->count('collection_game_id');

            $pending       = $totalGames - $playedCount;
            $completionPct = round(($playedCount / $totalGames) * 100);

            if ($pending === 0) {
                return null;
            }

            return [
                'id'            => (string) $student->id,
                'name'          => $student->fullName(),
                'risk'          => $student->studentMetric?->risk_level,
                'pending'       => $pending,
                'total'         => $totalGames,
                'completionPct' => $completionPct,
                'href'          => '/teacher/students/' . $student->id . '/report',
            ];
        })
        ->filter()
        ->sortByDesc('pending')
        ->values()
        ->take(15)
        ->all();

        return Inertia::render('Teacher/Dashboard', [
            'pendingStudents' => $pendingStudents,
        ]);
    }
}
