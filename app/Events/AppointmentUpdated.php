<?php

namespace App\Events;

use App\Models\EnsoAppointment;
use Carbon\Carbon;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AppointmentUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoAppointment $appointment,
        public string $familyName,
    ) {
        $this->appointment->loadMissing(['student.guardians', 'sop']);
    }

    public function broadcastOn(): array
    {
        $channels = [];

        if ($this->appointment->sop_id) {
            $channels[] = new PrivateChannel('notifications.user.' . $this->appointment->sop_id);
        }

        // Notify guardians when the appointment is waiting for their approval
        if ($this->appointment->status === 'pending_family') {
            foreach ($this->appointment->student?->guardians ?? [] as $guardian) {
                $channels[] = new PrivateChannel('notifications.user.' . $guardian->id);
            }
        }

        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'AppointmentUpdated';
    }

    public function broadcastWith(): array
    {
        $a = $this->appointment;

        return [
            'id'        => (string) $a->id,
            'title'     => $a->title,
            'status'    => $a->status,
            'familyName' => $this->familyName,
            'dateLabel' => Carbon::parse($a->start_time)->isoFormat('D MMM, HH:mm'),
        ];
    }
}
