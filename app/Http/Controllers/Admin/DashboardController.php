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
        $usersByRole = DB::table('enso_users_groups as ug')
            ->join('enso_groups as g', 'g.id', '=', 'ug.group_id')
            ->join('enso_roles_group_assignations as rga', 'rga.enso_group_id', '=', 'g.id')
            ->join('enso_roles as r', 'r.id', '=', 'rga.role_id')
            ->where('g.is_system', true)
            ->select('r.name', DB::raw('COUNT(DISTINCT ug.user_id) as count'))
            ->groupBy('r.name')
            ->pluck('count', 'r.name');

        $pendingAdminRequests = EnsoAdminRequest::where('status', 'pending')->count();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'students' => (int) ($usersByRole['student'] ?? 0),
                'teachers' => (int) ($usersByRole['teacher'] ?? 0),
                'sops'     => (int) ($usersByRole['sop']     ?? 0),
                'family'   => (int) ($usersByRole['family'] ?? 0),
            ],
            'pendingAdminRequests' => $pendingAdminRequests,
        ]);
    }
}
