<?php

namespace App\Events;

use App\Models\EnsoAdminRequest;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AdminRequestReceived implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoAdminRequest $adminRequest,
    ) {
        $this->adminRequest->loadMissing('sender');
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel('admin.requests')];
    }

    public function broadcastAs(): string
    {
        return 'AdminRequestReceived';
    }

    public function broadcastWith(): array
    {
        $r = $this->adminRequest;

        return [
            'id'         => (string) $r->id,
            'type'       => $r->type,
            'subject'    => $r->subject,
            'senderName' => $r->sender?->fullName() ?? '—',
        ];
    }
}
