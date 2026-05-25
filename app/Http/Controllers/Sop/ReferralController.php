<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoSopReferral;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReferralController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->input('status', 'all');

        $query = EnsoSopReferral::with(['teacher', 'student'])
            ->where('status', '!=', 'pending_family')
            ->orderByRaw("CASE WHEN urgency = 'high' AND status = 'pending' THEN 0 ELSE 1 END")
            ->orderByDesc('created_at');

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        $referrals = $query->paginate(15);

        return Inertia::render('Sop/Cases/Referrals', [
            'referrals'  => $referrals->map(fn($r) => [
                'id'          => (string) $r->id,
                'senderName'  => $r->teacher?->fullName() ?? '—',
                'senderRole'  => $r->sender_role ?? 'teacher',
                'studentName' => $r->student?->fullName() ?? '—',
                'studentId'   => (string) $r->student_id,
                'type'        => $r->type,
                'urgency'     => $r->urgency,
                'reason'      => $r->reason,
                'status'      => $r->status,
                'createdAt'   => $r->created_at?->isoFormat('DD MMM YYYY · HH:mm'),
            ]),
            'pagination' => [
                'currentPage' => $referrals->currentPage(),
                'totalItems'  => $referrals->total(),
                'pageSize'    => $referrals->perPage(),
            ],
            'filters' => ['status' => $status],
        ]);
    }

    public function resolve(string $id)
    {
        $referral = EnsoSopReferral::findOrFail($id);
        abort_unless($referral->status === 'pending', 422, 'La derivación ya ha sido procesada.');

        $referral->update(['status' => 'resolved']);

        return back()->with('success', 'Derivación marcada como resuelta.');
    }

    public function dismiss(string $id)
    {
        $referral = EnsoSopReferral::findOrFail($id);
        abort_unless($referral->status === 'pending', 422, 'La derivación ya ha sido procesada.');

        $referral->update(['status' => 'dismissed']);

        return back();
    }
}
