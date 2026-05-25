<?php

namespace App\Events;

use App\Models\EnsoAppointment;
use Carbon\Carbon;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Se emite cuando un alumno o familiar crea una solicitud de cita con status=pending_sop.
 * Broadcast dirigido al canal colectivo del SOP para que cualquier miembro
 * del equipo de orientación pueda aceptar o rechazar desde las notificaciones.
 */
class AppointmentRequested implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public EnsoAppointment $appointment,
        public string $requestedBy, // 'student' | 'family'
    ) {
        $this->appointment->loadMissing('student');
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel('sop.appointments')];
    }

    public function broadcastAs(): string
    {
        return 'AppointmentRequested';
    }

    public function broadcastWith(): array
    {
        $a = $this->appointment;

        return [
            'id'          => (string) $a->id,
            'title'       => $a->title,
            'studentName' => $a->student?->fullName() ?? '—',
            'requestedBy' => $this->requestedBy,
            'dateLabel'   => Carbon::parse($a->start_time)->isoFormat('D MMM · HH:mm'),
        ];
    }
}
