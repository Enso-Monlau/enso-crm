<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class MySpaceController extends Controller
{
    public function index()
    {
        /** @var EnsoUser $student */
        $student = Auth::user();

        $supportRequest = $student->activeSupportRequest()->with(['sop', 'messages.sender'])->first();

        if (!$supportRequest) {
            return Inertia::render('Student/MySpace', [
                'status'         => 'none',
                'conversationId' => null,
                'messages'       => [],
                'currentUserId'  => (string) $student->id,
                'sopName'        => '—',
            ]);
        }

        $messages = $supportRequest->status === 'approved'
            ? $supportRequest->messages->map(fn($m) => [
                'id'         => (string) $m->id,
                'senderId'   => (string) $m->sender_id,
                'senderName' => $m->sender->fullName(),
                'senderRole' => $m->sender_id === $supportRequest->sop_id ? 'sop' : 'student',
                'content'    => $m->content,
                'sentAt'     => Carbon::parse($m->sent_at)->isoFormat('HH:mm'),
            ])->values()
            : [];

        return Inertia::render('Student/MySpace', [
            'status'         => $supportRequest->status,
            'conversationId' => (string) $supportRequest->id,
            'messages'       => $messages,
            'currentUserId'  => (string) $student->id,
            'sopName'        => $supportRequest->sop?->fullName() ?? 'Orientación',
        ]);
    }
}
