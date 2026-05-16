<?php

namespace App\Events;

use App\Models\EnsoChatMessage;
use Carbon\Carbon;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ChatMessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public EnsoChatMessage $message)
    {
        $this->message->load('sender');
    }

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chat.' . $this->message->support_request_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'ChatMessageSent';
    }

    public function broadcastWith(): array
    {
        $sender = $this->message->sender;

        return [
            'id'         => (string) $this->message->id,
            'senderId'   => (string) $this->message->sender_id,
            'senderName' => $sender->fullName(),
            'senderRole' => $sender->activeRole()?->name === 'sop' ? 'sop' : 'student',
            'content'    => $this->message->content,
            'sentAt'     => Carbon::parse($this->message->sent_at)->format('H:i'),
        ];
    }
}
