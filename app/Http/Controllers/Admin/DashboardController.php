<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoAdminRequest;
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

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'students' => (int) ($usersByRole['student'] ?? 0),
                'teachers' => (int) ($usersByRole['teacher'] ?? 0),
                'sops'     => (int) ($usersByRole['sop']     ?? 0),
                'tutors'   => (int) ($usersByRole['tutor']   ?? 0),
            ],
            'pendingAdminRequests' => $pendingAdminRequests,
        ]);
    }
}
