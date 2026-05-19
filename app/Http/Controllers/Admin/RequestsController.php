<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EnsoAdminRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RequestsController extends Controller
{
    public function index()
    {
        $requests = EnsoAdminRequest::with('sender')
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 ELSE 1 END")
            ->orderByDesc('created_at')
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

        return Inertia::render('Admin/Requests', [
            'requests' => $requests,
        ]);
    }
}
