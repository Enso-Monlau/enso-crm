<?php

namespace App\Events;

use App\Models\EnsoUser;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class StudentSentMessage implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoUser $student,
        public EnsoUser $guardian,
    ) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('notifications.user.' . $this->guardian->id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'StudentSentMessage';
    }

    public function broadcastWith(): array
    {
        return [
            'studentName' => $this->student->fullName(),
        ];
    }
}
