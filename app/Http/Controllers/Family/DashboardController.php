<?php

namespace App\Http\Controllers\Family;

use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use App\Models\EnsoGameSession;
use App\Models\EnsoSopReferral;
use App\Models\EnsoSupportRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        /** @var \App\Models\EnsoUser $family */
        $family = Auth::user();

        $students = $family->students()
            ->with(['studentMetric', 'todayMood', 'ensoGroups'])
            ->latest('enso_users.created_at')
            ->get();

        if ($students->isEmpty()) {
            return Inertia::render('Family/Dashboard', [
                'students'              => [],
                'selectedStudent'       => null,
                'mood'                  => null,
                'riskLevel'             => null,
                'hasPendingAppointment'       => false,
                'hasPendingChatRequest'       => false,
                'gameSessions'                => [],
                'chatRequests'                => [],
                'sessionRequests'             => [],
                'appointmentReferralRequests' => [],
            ]);
        }

        $selectedId = $request->input('student', $students->first()->id);
        $student    = $students->firstWhere('id', $selectedId) ?? $students->first();

        $group = $student->ensoGroups->first(fn($g) => !$g->is_system);

        $mood      = $student->todayMood?->mood;
        $riskLevel = $student->studentMetric?->risk_level;

        $gameSessions = EnsoGameSession::with(['collectionGame.game'])
            ->where('student_id', $student->id)
            ->orderByDesc('played_at')
            ->limit(5)
            ->get()
            ->map(fn($s) => [
                'id'       => (string) $s->id,
                'gameName' => $s->collectionGame->game->name ?? '—',
                'playedAt' => $s->played_at?->isoFormat('DD MMM · HH:mm'),
                'isValid'  => $s->is_valid,
            ]);

        $chatRequests = EnsoSupportRequest::where('student_id', $student->id)
            ->where('status', 'pending_family')
            ->with(['sop'])
            ->latest()
            ->get()
            ->map(fn($r) => [
                'id'           => (string) $r->id,
                'studentName'  => $student->fullName(),
                'sopName'      => $r->sop?->fullName() ?? '—',
                'requestedAt'  => $r->created_at?->diffForHumans(),
                'requestedBy'  => $r->requested_by,
            ]);

        $sessionRequests = EnsoAppointment::where('student_id', $student->id)
            ->where('status', 'pending_family')
            ->with(['sop'])
            ->orderBy('start_time')
            ->get()
            ->map(fn($a) => [
                'id'        => (string) $a->id,
                'title'     => $a->title,
                'sopName'   => $a->sop?->fullName() ?? '—',
                'startDate' => Carbon::parse($a->start_time)->isoFormat('dddd D [de] MMMM'),
                'startTime' => Carbon::parse($a->start_time)->format('H:i'),
            ]);

        $appointmentReferralRequests = EnsoSopReferral::where('student_id', $student->id)
            ->where('type', 'appointment')
            ->where('status', 'pending_family')
            ->where('sender_role', '!=', 'family')
            ->latest()
            ->get()
            ->map(fn($r) => [
                'id'          => (string) $r->id,
                'studentName' => $student->fullName(),
                'reason'      => $r->reason,
                'requestedAt' => $r->created_at?->diffForHumans(),
            ]);

        $studentsData = $students->map(fn($s) => [
            'id'               => (string) $s->id,
            'name'             => $s->fullName(),
            'group'            => $s->ensoGroups->first(fn($g) => !$g->is_system)?->name ?? '—',
            'relationshipType' => $s->pivot->relationship_type_id ?? '',
        ]);

        return Inertia::render('Family/Dashboard', [
            'students'        => $studentsData,
            'selectedStudent' => [
                'id'               => (string) $student->id,
                'name'             => $student->fullName(),
                'group'            => $group?->name ?? '—',
                'relationshipType' => $student->pivot->relationship_type_id ?? '',
            ],
            'mood'                  => $mood,
            'riskLevel'             => $riskLevel,
            'hasPendingAppointment' => EnsoSopReferral::where('student_id', $student->id)
                ->where('type', 'appointment')
                ->where('sender_role', 'family')
                ->where('status', 'pending')
                ->exists(),
            'hasPendingChatRequest' => EnsoSupportRequest::where('student_id', $student->id)
                ->where('status', 'approved')
                ->exists(),
            'gameSessions'                => $gameSessions,
            'chatRequests'                => $chatRequests,
            'sessionRequests'             => $sessionRequests,
            'appointmentReferralRequests' => $appointmentReferralRequests,
        ]);
    }
}
