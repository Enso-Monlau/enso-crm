<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoSupportRequest;
use Carbon\Carbon;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        // Casos SOP activos: pendientes de tutor y aprobados (con o sin SOP asignado)
        $activeCases = EnsoSupportRequest::with(['student', 'latestMessage'])
            ->whereIn('status', ['pending_tutor', 'approved'])
            ->orderByDesc('updated_at')
            ->limit(10)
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

        return Inertia::render('Sop/Dashboard', [
            'activeCases' => $activeCases,
        ]);
    }
}
