<?php

namespace App\Http\Controllers\Sop;

use App\Events\ChatMessageSent;
use App\Http\Controllers\Controller;
use App\Models\EnsoChatMessage;
use App\Models\EnsoSupportRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ChatController extends Controller
{
    public function index(string $caseId = null)
    {
        $sop = Auth::user();

        $conversations = EnsoSupportRequest::with(['student', 'messages' => fn($q) => $q->latest('sent_at')->limit(1)])
            ->whereIn('status', ['pending_tutor', 'approved', 'closed'])
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn($r) => [
                'id'            => (string) $r->id,
                'studentId'     => (string) $r->student_id,
                'studentName'   => $r->student->fullName(),
                'studentEmail'  => $r->student->email ?? '',
                'lastMessage'   => $r->messages->first()?->content ?? 'Sin mensajes',
                'lastMessageAt' => $r->messages->first()?->sent_at
                    ? Carbon::parse($r->messages->first()->sent_at)->diffForHumans()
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
                'id'           => (string) $supportRequest->id,
                'studentId'    => (string) $supportRequest->student_id,
                'studentName'  => $supportRequest->student->fullName(),
                'studentEmail' => $supportRequest->student->email ?? '',
                'lastMessage'  => '',
                'lastMessageAt'=> '',
                'unreadCount'  => 0,
                'status'       => $supportRequest->status,
            ];

            if ($supportRequest->status === 'approved') {
                $messages = $supportRequest->messages->map(fn($m) => [
                    'id'         => (string) $m->id,
                    'senderId'   => (string) $m->sender_id,
                    'senderName' => $m->sender->fullName(),
                    'senderRole' => $m->sender_id === $sop->id ? 'sop' : 'student',
                    'content'    => $m->content,
                    'sentAt'     => Carbon::parse($m->sent_at)->isoFormat('HH:mm'),
                ])->values()->all();

                // Asignar SOP a la conversación si no tiene uno
                if (!$supportRequest->sop_id) {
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

    public function close(string $caseId)
    {
        $supportRequest = EnsoSupportRequest::where('id', $caseId)
            ->whereIn('status', ['approved'])
            ->firstOrFail();

        $supportRequest->update(['status' => 'closed']);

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
