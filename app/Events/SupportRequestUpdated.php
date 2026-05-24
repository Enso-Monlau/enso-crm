<?php

namespace App\Events;

use App\Models\EnsoSupportRequest;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class SupportRequestUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoSupportRequest $supportRequest,
        public ?string $tutorName = null,
    ) {
        $this->supportRequest->loadMissing([
            'student.tutors',
            'messages' => fn($q) => $q->latest('sent_at')->limit(1),
        ]);
    }

    public function broadcastOn(): array
    {
        $channels = [
            new PrivateChannel('sop.inbox'),
        ];

        if ($this->supportRequest->student_id) {
            $channels[] = new PrivateChannel('notifications.user.' . $this->supportRequest->student_id);
        }

        foreach ($this->supportRequest->student?->tutors ?? [] as $tutor) {
            $channels[] = new PrivateChannel('notifications.user.' . $tutor->id);
        }

        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'SupportRequestUpdated';
    }

    public function broadcastWith(): array
    {
        $req     = $this->supportRequest;
        $lastMsg = $req->messages->first();

        return [
            'conversation' => [
                'id'            => (string) $req->id,
                'studentId'     => (string) $req->student_id,
                'studentName'   => $req->student?->fullName() ?? '',
                'studentEmail'  => $req->student?->email ?? '',
                'lastMessage'   => $lastMsg?->content ?? 'Sin mensajes',
                'lastMessageAt' => $req->updated_at->diffForHumans(),
                'unreadCount'   => 0,
                'status'        => $req->status,
            ],
            'tutorName' => $this->tutorName,
        ];
    }
}
