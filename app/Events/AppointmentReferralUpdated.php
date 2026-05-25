<?php

namespace App\Events;

use App\Models\EnsoSopReferral;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AppointmentReferralUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoSopReferral $referral,
    ) {
        $this->referral->loadMissing(['student.guardians']);
    }

    public function broadcastOn(): array
    {
        $channels = [];
        foreach ($this->referral->student?->guardians ?? [] as $guardian) {
            $channels[] = new PrivateChannel('notifications.user.' . $guardian->id);
        }
        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'AppointmentReferralUpdated';
    }

    public function broadcastWith(): array
    {
        return [
            'id'     => (string) $this->referral->id,
            'status' => $this->referral->status,
        ];
    }
}
