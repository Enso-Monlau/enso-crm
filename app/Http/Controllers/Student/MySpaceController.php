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
        $student  = EnsoUser::with('user.userData')->findOrFail(Auth::id());
        $hasFamily = $student->guardians()->exists();
        $isMinor   = $student->isMinor();

        $supportRequest = $student->activeSupportRequest()->with(['sop', 'messages.sender'])->first();

        if (!$supportRequest) {
            return Inertia::render('Student/MySpace', [
                'status'          => 'none',
                'hasFamily'       => $hasFamily,
                'isMinor'         => $isMinor,
                'birthdateKnown'  => $isMinor !== null,
                'conversationId'  => null,
                'messages'        => [],
                'currentUserId'   => (string) $student->id,
                'sopName'         => '—',
            ]);
        }

        // Mostrar mensajes tanto en conversaciones activas como cerradas
        $messages = in_array($supportRequest->status, ['approved', 'closed'])
            ? $supportRequest->messages->map(fn($m) => [
                'id'         => (string) $m->id,
                'senderId'   => (string) $m->sender_id,
                'senderName' => $m->sender->fullName(),
                'senderRole' => $m->sender_id === $supportRequest->sop_id ? 'sop' : 'student',
                'content'    => $m->content,
                'sentAt'     => Carbon::parse($m->sent_at)->isoFormat('HH:mm'),
            ])->values()->all()
            : [];

        return Inertia::render('Student/MySpace', [
            'status'         => $supportRequest->status,
            'hasFamily'      => $hasFamily,
            'isMinor'        => $isMinor,
            'birthdateKnown' => $isMinor !== null,
            'conversationId' => (string) $supportRequest->id,
            'messages'       => $messages,
            'currentUserId'  => (string) $student->id,
            'sopName'        => $supportRequest->sop?->fullName() ?? 'Orientación',
        ]);
    }
}
