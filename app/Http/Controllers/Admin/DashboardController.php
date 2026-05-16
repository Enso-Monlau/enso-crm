<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoAdminRequest;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        // ── KPIs ──────────────────────────────────────────────────────────────
        $usersByRole = DB::table('enso_roles_assignations')
            ->join('enso_roles', 'enso_roles.id', '=', 'enso_roles_assignations.role_id')
            ->select('enso_roles.name', DB::raw('COUNT(*) as count'))
            ->groupBy('enso_roles.name')
            ->pluck('count', 'enso_roles.name');

        $pendingAdminRequests = EnsoAdminRequest::where('status', 'pending')->count();

        // ── Solicitudes recientes pendientes ─────────────────────────────────
        $adminRequests = EnsoAdminRequest::with('sender')
            ->orderBy('status')          // pending first
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(fn($r) => [
                'id'         => (string) $r->id,
                'type'       => $r->type,
                'subject'    => $r->subject,
                'body'       => $r->body,
                'status'     => $r->status,
                'senderName' => $r->sender?->fullName() ?? '—',
                'senderRole' => $r->sender?->activeRole()?->name ?? '—',
                'createdAt'  => Carbon::parse($r->created_at)->isoFormat('D MMM, HH:mm'),
            ]);

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'students' => (int) ($usersByRole['student'] ?? 0),
                'teachers' => (int) ($usersByRole['teacher'] ?? 0),
                'sops'     => (int) ($usersByRole['sop']     ?? 0),
                'tutors'   => (int) ($usersByRole['tutor']   ?? 0),
            ],
            'pendingAdminRequests' => $pendingAdminRequests,
            'adminRequests'        => $adminRequests,
        ]);
    }
}
