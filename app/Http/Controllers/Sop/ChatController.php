<?php

namespace App\Http\Controllers\Sop;

use App\Events\ChatMessageSent;
use App\Events\SupportRequestUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoChatMessage;
use App\Models\EnsoSupportRequest;
use App\Models\EnsoUser;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ChatController extends Controller
{
    public function index(string $caseId = null)
    {
        $sop = Auth::user();

        // latestMessage usa latestOfMany → eager load correcto, devuelve el ÚLTIMO mensaje
        $conversations = EnsoSupportRequest::with(['student', 'latestMessage'])
            ->whereIn('status', ['pending_family', 'approved', 'closed'])
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn($r) => [
                'id'            => (string) $r->id,
                'studentId'     => (string) $r->student_id,
                'studentName'   => $r->student->fullName(),
                'studentEmail'  => $r->student->email ?? '',
                'lastMessage'   => $r->latestMessage?->content ?? 'Sin mensajes',
                'lastMessageAt' => $r->latestMessage?->sent_at
                    ? Carbon::parse($r->latestMessage->sent_at)->diffForHumans()
                    : $r->created_at->diffForHumans(),
                'unreadCount'   => 0,
                'status'        => $r->status,
            ]);

        $activeConversation = null;
        $messages           = [];

        if ($caseId) {
            $supportRequest = EnsoSupportRequest::with(['student', 'messages.sender'])
                ->findOrFail($caseId);

            $activeConversation = [
                'id'            => (string) $supportRequest->id,
                'studentId'     => (string) $supportRequest->student_id,
                'studentName'   => $supportRequest->student->fullName(),
                'studentEmail'  => $supportRequest->student->email ?? '',
                'lastMessage'   => '',
                'lastMessageAt' => '',
                'unreadCount'   => 0,
                'status'        => $supportRequest->status,
            ];

            // Cargar mensajes tanto en conversaciones activas como cerradas
            if (in_array($supportRequest->status, ['approved', 'closed'])) {
                $messages = $supportRequest->messages->map(fn($m) => [
                    'id'         => (string) $m->id,
                    'senderId'   => (string) $m->sender_id,
                    'senderName' => $m->sender->fullName(),
                    'senderRole' => $m->sender_id === $sop->id ? 'sop' : 'student',
                    'content'    => $m->content,
                    'sentAt'     => Carbon::parse($m->sent_at)->isoFormat('HH:mm'),
                ])->values()->all();

                // Asignar SOP solo en conversaciones todavía abiertas
                if ($supportRequest->status === 'approved' && !$supportRequest->sop_id) {
                    $supportRequest->update(['sop_id' => $sop->id]);
                }
            }
        }

        return Inertia::render('Sop/Chat', [
            'conversations'      => $conversations,
            'activeConversation' => $activeConversation,
            'messages'           => $messages,
            'currentUserId'      => (string) $sop->id,
        ]);
    }

    public function initiate(Request $request)
    {
        $sop  = EnsoUser::findOrFail(Auth::id());
        $data = $request->validate(['student_id' => 'required|exists:enso_users,id']);

        $student = EnsoUser::with('user.userData')->findOrFail($data['student_id']);

        $isMinor   = $student->isMinor();
        $hasFamily = $student->guardians()->exists();

        abort_if($isMinor === null, 422, 'La fecha de nacimiento del alumno no está registrada.');
        if ($isMinor === true && !$hasFamily) {
            abort(422, 'El alumno es menor de edad y no tiene familiar legal asignado.');
        }

        $existing = EnsoSupportRequest::where('student_id', $student->id)
            ->whereNotIn('status', ['rejected', 'closed'])
            ->exists();
        abort_if($existing, 422, 'Este alumno ya tiene una conversación activa o pendiente.');

        $supportRequest = EnsoSupportRequest::create([
            'student_id'   => $student->id,
            'sop_id'       => $sop->id,
            'requested_by' => 'sop',
            'status'       => $hasFamily ? 'pending_family' : 'approved',
        ]);

        broadcast(new SupportRequestUpdated($supportRequest->fresh()));

        return redirect()->route('sop.chat', $supportRequest->id);
    }

    public function close(string $caseId)
    {
        $supportRequest = EnsoSupportRequest::where('id', $caseId)
            ->where('status', 'approved')
            ->firstOrFail();

        $supportRequest->update(['status' => 'closed']);

        broadcast(new SupportRequestUpdated($supportRequest->fresh()));

        return redirect()->route('sop.chat');
    }

    public function sendMessage(Request $request, string $caseId)
    {
        $sop            = Auth::user();
        $supportRequest = EnsoSupportRequest::where('id', $caseId)
            ->where('status', 'approved')
            ->firstOrFail();

        $data = $request->validate(['content' => 'required|string|max:2000']);

        $message = EnsoChatMessage::create([
            'support_request_id' => $supportRequest->id,
            'sender_id'          => $sop->id,
            'content'            => $data['content'],
            'sent_at'            => now(),
        ]);

        $supportRequest->touch();

        broadcast(new ChatMessageSent($message))->toOthers();

        return response()->json([
            'id'         => (string) $message->id,
            'senderId'   => (string) $sop->id,
            'senderName' => 'Tú',
            'senderRole' => 'sop',
            'content'    => $message->content,
            'sentAt'     => Carbon::parse($message->sent_at)->format('H:i'),
        ]);
    }
}
