<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoGameSession;
use App\Models\EnsoGroup;
use App\Models\EnsoSopReferral;
use App\Models\EnsoSupportRequest;
use Carbon\Carbon;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        // ── Chats pendientes (máx. 5) ─────────────────────────────────────────
        $activeCases = EnsoSupportRequest::with(['student', 'latestMessage'])
            ->whereIn('status', ['pending_tutor', 'approved'])
            ->orderByDesc('updated_at')
            ->limit(5)
            ->get()
            ->map(fn($r) => [
                'id'            => (string) $r->id,
                'studentName'   => $r->student?->fullName() ?? '—',
                'studentEmail'  => $r->student?->email ?? '',
                'status'        => $r->status,
                'lastMessage'   => $r->latestMessage?->content ?? 'Sin mensajes',
                'lastMessageAt' => $r->latestMessage?->sent_at
                    ? Carbon::parse($r->latestMessage->sent_at)->diffForHumans()
                    : $r->created_at->diffForHumans(),
                'href'          => '/sop/chat/' . $r->id,
            ]);

        // ── Alumnos con tareas pendientes ─────────────────────────────────────
        $myGroupIds = $this->myManagedGroupIds();

        $groups = EnsoGroup::with([
            'ensoUsers' => fn($q) => $q->whereHas('activeRoleAssignation.role', fn($r) => $r->where('name', 'student')),
            'collections.collectionGames',
        ])->whereIn('id', $myGroupIds)->latest()->get();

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

            if ($collectionGameIds->isEmpty()) return null;

            $totalGames = $collectionGameIds->count();

            $playedCount = EnsoGameSession::where('student_id', $student->id)
                ->whereIn('collection_game_id', $collectionGameIds)
                ->where('is_valid', true)
                ->distinct('collection_game_id')
                ->count('collection_game_id');

            $pending       = $totalGames - $playedCount;
            $completionPct = round(($playedCount / $totalGames) * 100);

            if ($pending === 0) return null;

            return [
                'id'            => (string) $student->id,
                'name'          => $student->fullName(),
                'group'         => $studentGroups->first()->name ?? '—',
                'pending'       => $pending,
                'total'         => $totalGames,
                'completionPct' => $completionPct,
                'href'          => '/sop/students/' . $student->id . '/report',
            ];
        })
        ->filter()
        ->sortByDesc('pending')
        ->values()
        ->take(15)
        ->all();

        // ── Derivaciones de profesores pendientes ─────────────────────────────
        $pendingReferrals = EnsoSopReferral::with(['teacher', 'student'])
            ->where('status', 'pending')
            ->orderByRaw("CASE WHEN urgency = 'high' THEN 0 ELSE 1 END")
            ->orderBy('created_at')
            ->limit(20)
            ->get()
            ->map(fn($r) => [
                'id'          => (string) $r->id,
                'teacherName' => $r->teacher?->fullName() ?? '—',
                'studentName' => $r->student?->fullName() ?? '—',
                'studentId'   => (string) $r->student_id,
                'type'        => $r->type,
                'urgency'     => $r->urgency,
                'reason'      => $r->reason,
                'createdAt'   => $r->created_at?->diffForHumans(),
            ]);

        return Inertia::render('Sop/Dashboard', [
            'activeCases'      => $activeCases,
            'pendingStudents'  => $pendingStudents,
            'pendingReferrals' => $pendingReferrals,
        ]);
    }
}
